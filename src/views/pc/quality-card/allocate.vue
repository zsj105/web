<template>
  <div class="page-container">
    <div class="search-card">
      <el-form :inline="true" size="small">
        <el-form-item label="持卡主体">
          <el-input v-model="searchName" placeholder="搜索姓名" clearable @input="filterData" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="showAllocateForm" v-if="userRoles.includes('管理员')">发放补充品控卡</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-card">
      <el-table :data="filteredList" stripe v-loading="loading" size="small" empty-text="暂无数据">
        <el-table-column prop="user_name" label="持卡主体" width="120" />
        <el-table-column label="主体类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.user_type === 2 ? 'success' : 'primary'" size="small">
              {{ row.user_type === 2 ? '私顾' : 'B级' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="可用张数" width="200">
          <template #default="{ row }">
            <el-tag size="small" type="success">初始: {{ row.initial_balance }}</el-tag>
            <el-tag size="small" type="warning">补充: {{ row.supplement_balance }}</el-tag>
            <span style="margin-left:8px;font-weight:600">总计: {{ row.initial_balance + row.supplement_balance }}</span>
          </template>
        </el-table-column>
        <el-table-column label="累计金额" width="120">
          <template #default="{ row }"><span class="text-red font-bold">¥{{ row.total_amount }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="viewRecords(row)">明细</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="showAllocate" title="发放补充品控卡" width="550px" destroy-on-close>
      <el-form :model="allocateForm" ref="allocateFormRef" label-width="110px" size="small" :rules="allocateRules">
        <el-form-item label="分配类型" prop="user_type">
          <el-select v-model="allocateForm.user_type" style="width:100%" @change="handleTypeChange">
            <el-option label="B级" :value="3" />
            <el-option label="私人旅游顾问" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="持卡主体" prop="user_id">
          <el-select v-model="allocateForm.user_id" placeholder="选择持卡主体" style="width:100%" filterable @change="handleUserChange">
            <el-option v-for="o in userOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="卡片类型">
          <div class="card-type-badge">
            <span>补充品控卡</span>
            <span class="tier">第{{ supplementTimes + 1 }}次购买</span>
            <span class="price">¥{{ unitPrice }}/张</span>
          </div>
        </el-form-item>
        <el-form-item label="发放张数" prop="initial_balance">
          <el-input-number v-model="allocateForm.initial_balance" :min="1" :max="5" />
          <div style="margin-left:8px;display:inline-flex;gap:4px">
            <el-button size="small" @click="allocateForm.initial_balance = Math.min(1, 5)">+1</el-button>
            <el-button size="small" @click="allocateForm.initial_balance = Math.min(3, 5)">+3</el-button>
            <el-button size="small" @click="allocateForm.initial_balance = Math.min(5, 5)">+5</el-button>
          </div>
          <div style="margin-left:12px;color:#64748b;font-size:13px">
            ¥{{ unitPrice }}/张 × {{ allocateForm.initial_balance }} = <span class="text-red font-bold">¥{{ allocateForm.initial_balance * unitPrice }}</span>
          </div>
        </el-form-item>
        <el-form-item label="发放说明" prop="remark">
          <el-input v-model="allocateForm.remark" type="textarea" :rows="2" placeholder="输入分配原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAllocate = false">取消</el-button>
        <el-button type="primary" :loading="allocateLoading" @click="submitAllocate">确认发放</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="showHistory" title="品控卡流水" size="600px" destroy-on-close>
      <div v-if="currentUser">
        <h4 style="margin-bottom:12px">{{ currentUser.user_name }} 的卡片流水</h4>
        <el-table :data="historyRecords" stripe size="small" v-loading="historyLoading" empty-text="暂无记录">
          <el-table-column label="时间" width="150">
            <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
          </el-table-column>
          <el-table-column label="类型" width="80">
            <template #default="{ row }">
              <el-tag :type="row.change_amount > 0 ? 'success' : 'danger'" size="small">{{ row.change_amount > 0 ? '增加' : '减少' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="数量" width="80">
            <template #default="{ row }">{{ row.change_amount }} 张</template>
          </el-table-column>
          <el-table-column label="卡片类型" width="100">
            <template #default="{ row }">
              <el-tag :type="row.card_source === 1 ? 'success' : 'warning'" size="small">{{ row.card_source === 1 ? '初始' : '补充' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="备注" show-overflow-tooltip />
        </el-table>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getBalanceList, getRecordList, getUserRole, getSGLeaders, getSGUsers, getSupplementPrice, allocate } from '@/api/quality-card'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'

const router = useRouter()

const loading = ref(false)
const allList = ref<any[]>([])
const filteredList = ref<any[]>([])
const searchName = ref('')
const userRoles = ref<string[]>([])
const showAllocate = ref(false)
const allocateLoading = ref(false)
const allocateFormRef = ref<FormInstance>()
const userOptions = ref<any[]>([])
const unitPrice = ref(3000)
const supplementTimes = ref(0)
const showHistory = ref(false)
const historyLoading = ref(false)
const currentUser = ref<any>(null)
const historyRecords = ref<any[]>([])

const allocateForm = ref({ user_type: 3, user_id: '', submit_user_id: '', user_name: '', card_source: 2, initial_balance: 1, remark: '', b_org_id: null, c_org_id: null })

const allocateRules: FormRules = {
  user_type: [{ required: true, message: '请选择分配类型', trigger: 'change' }],
  user_id: [{ required: true, message: '请选择持卡主体', trigger: 'change' }],
}

const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const fetchData = async () => {
  loading.value = true
  try {
    const [resB, resSG] = await Promise.all([
      getBalanceList({ userType: 3, page: 1, size: 9999 }),
      getBalanceList({ userType: 2, page: 1, size: 9999 }),
    ])
    allList.value = [...(resB.data || []), ...(resSG.data || [])]
    filteredList.value = allList.value
  } finally { loading.value = false }
}

const filterData = () => {
  if (!searchName.value) { filteredList.value = allList.value; return }
  const kw = searchName.value.toLowerCase()
  filteredList.value = allList.value.filter((i: any) => i.user_name?.toLowerCase().includes(kw))
}

const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data?.roles) userRoles.value = res.data.roles
    if (!userRoles.value.includes('管理员')) {
      ElMessage.warning('仅管理员可管理品控卡')
      router.push('/pc/quality-card')
      return
    }
  } catch {}
}

const showAllocateForm = () => {
  allocateForm.value = { user_type: 3, user_id: '', submit_user_id: '', user_name: '', card_source: 2, initial_balance: 1, remark: '', b_org_id: null, c_org_id: null }
  showAllocate.value = true
  fetchUserOptions()
}

const fetchUserOptions = async () => {
  userOptions.value = []
  try {
    if (allocateForm.value.user_type === 3) {
      const res = await getSGLeaders()
      userOptions.value = (res.data || []).filter((i: any) => i.user_type === 3).map((i: any) => ({
        value: `${i.userid}_${i.b_org_id}`, userid: i.userid, label: i.name, user_type: i.user_type, b_org_id: i.b_org_id || null,
      }))
    } else {
      const res = await getSGUsers()
      userOptions.value = (res.data || []).map((i: any) => ({
        value: i.userid, userid: i.userid, label: i.name, user_type: i.user_type, c_org_id: i.c_org_id || null, b_org_id: i.b_org_id || null,
      }))
    }
  } catch {}
}

const handleTypeChange = () => {
  allocateForm.value.user_id = ''
  allocateForm.value.submit_user_id = ''
  allocateForm.value.user_name = ''
  allocateForm.value.b_org_id = null
  allocateForm.value.c_org_id = null
  fetchUserOptions()
}

const fetchSupplementPrice = async () => {
  try {
    const res = await getSupplementPrice({ userType: allocateForm.value.user_type, userId: allocateForm.value.submit_user_id, cOrgId: allocateForm.value.c_org_id, bOrgId: allocateForm.value.b_org_id })
    if (res.code === 0 && res.data) {
      supplementTimes.value = res.data.supplement_times
      unitPrice.value = res.data.unit_price
    }
  } catch {}
}

const handleUserChange = (val: string) => {
  const user = userOptions.value.find((o: any) => o.value === val)
  if (user) {
    allocateForm.value.user_name = user.label
    allocateForm.value.submit_user_id = user.userid || val
    allocateForm.value.b_org_id = user.b_org_id || null
    allocateForm.value.c_org_id = user.c_org_id || null
    fetchSupplementPrice()
  }
}

const submitAllocate = async () => {
  const valid = await allocateFormRef.value?.validate().catch(() => false)
  if (!valid) return
  allocateLoading.value = true
  try {
    const res = await allocate({
      user_type: allocateForm.value.user_type,
      user_id: allocateForm.value.submit_user_id,
      user_name: allocateForm.value.user_name,
      amount: allocateForm.value.initial_balance,
      card_source: allocateForm.value.card_source,
      b_org_id: allocateForm.value.b_org_id,
      c_org_id: allocateForm.value.c_org_id,
    })
    if (res.code === 0) {
      ElMessage.success('分配成功')
      showAllocate.value = false
      fetchData()
    }
  } finally { allocateLoading.value = false }
}

const viewRecords = async (row: any) => {
  currentUser.value = row
  showHistory.value = true
  historyLoading.value = true
  try {
    const res = await getRecordList({ userType: row.user_type, userId: row.user_id, page: 1, size: 50 })
    historyRecords.value = res.data || []
  } finally { historyLoading.value = false }
}

onMounted(() => { fetchUserRole(); fetchData() })
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px; }
.search-card { background: #fff; padding: 16px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); transition: all .2s ease; }
.search-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.table-card { background: #fff; padding: 16px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); transition: all .2s ease; }
.table-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.table-card :deep(.el-table__header-wrapper th) { background: #f8fafc; color: #475569; font-weight: 600; }
.table-card :deep(.el-table__body tr:hover td) { background: #f1f5f9 !important; }
.text-red { color: #dc2626; font-weight: 600; }
.font-bold { font-weight: 700; }
.card-type-badge { display: flex; align-items: center; gap: 8px; background: #fefce8; border: 1px solid #fde68a; border-radius: 8px; padding: 8px 14px; font-size: 13px; font-weight: 600; color: #92400e; width: 100%; }
.card-type-badge .tier { font-size: 11px; color: #fff; background: #d97706; border-radius: 10px; padding: 0 8px; line-height: 20px; }
.card-type-badge .price { margin-left: auto; color: #d97706; }
:deep(.el-dialog) { border-radius: 8px; }
:deep(.el-dialog__body) { padding: 20px 24px; }
:deep(.el-drawer) { border-radius: 8px 0 0 8px; }
</style>
