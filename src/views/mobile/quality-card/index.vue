<template>
  <div class="app-container">
    <!-- 头部：余额统计 -->
    <div class="section-title">
      <span>品控卡余额 <span class="user-badge" v-if="displayName">({{ displayName }})</span></span>
      <div class="balance-details" v-if="myCard">
        <el-tag type="success" effect="dark" class="m-r-8">初始: {{ myCard.initial_balance || 0 }}</el-tag>
        <el-tag type="warning" effect="dark">补充: {{ myCard.supplement_balance || 0 }}</el-tag>
      </div>
    </div>

    <!-- 操作入口 -->
    <div class="quick-actions">
      <el-button type="primary" size="large" icon="Plus" @click="handleApply" class="apply-main-btn" v-if="myUserType === 1 || myUserType === 2">发起申请</el-button>
      <el-button type="warning" size="large" icon="TrendCharts" @click="showDistribute = true" class="apply-main-btn" v-if="userRoles.includes('B级')" style="margin-top:12px">分发品控卡</el-button>
    </div>

    <!-- 分卡弹窗 -->
    <el-dialog v-model="showDistribute" title="分发品控卡" width="420px" destroy-on-close>
      <el-form :model="distributeForm" ref="distributeFormRef" label-position="top">
        <el-form-item label="选择B级部门" v-if="bOrgList.length > 1">
          <el-select v-model="selectedBOrgId" placeholder="请选择B级部门" style="width: 100%" @change="onDistributeBOrgChange">
            <el-option v-for="item in bOrgList" :key="item.id" :label="item.org_name" :value="item.id" />
          </el-select>
        </el-form-item>
        <div class="b-org-balance" v-if="distributeBOrgBalance">
          <span>当前余额：</span>
          <el-tag type="success" size="small">初始 {{ distributeBOrgBalance.initial_balance || 0 }}</el-tag>
          <el-tag type="warning" size="small">补充 {{ distributeBOrgBalance.supplement_balance || 0 }}</el-tag>
          <el-tag type="info" size="small">总计 {{ (distributeBOrgBalance.initial_balance || 0) + (distributeBOrgBalance.supplement_balance || 0) }}</el-tag>
        </div>
        <el-form-item label="接收人" prop="userId" :rules="[{ required: true, message: '请选择接收人' }]">
          <el-select v-model="distributeForm.userId" placeholder="请选择C级人员" style="width: 100%" filterable>
            <el-option v-for="item in cLevelOptions" :key="item.userid" :label="item.name" :value="item.userid" />
          </el-select>
        </el-form-item>
        <el-form-item label="分配张数" prop="amount" :rules="[{ required: true, message: '请输入张数' }]">
          <el-input-number v-model="distributeForm.amount" :min="1" :max="100" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDistribute = false">取消</el-button>
        <el-button type="primary" :loading="distributeLoading" @click="handleDistribute">确认分配</el-button>
      </template>
    </el-dialog>

    <!-- 角色信息展示 -->
    <div class="role-info" v-if="userRoles.length > 0">
      <el-tag v-for="role in userRoles" :key="role" :type="getRoleTagType(role)" size="small" class="m-r-8 m-b-8">{{ role }}</el-tag>
    </div>

    <!-- 卡片消耗与变动明细 -->
    <div class="records-section glass-card m-t-24">
      <div class="records-header">
        <span class="title">卡片变动明细</span>
        <el-tag type="info" size="small" class="total-count-tag" effect="plain">共 {{ recordTotal }} 笔</el-tag>
      </div>

      <div class="pc-record-table" v-loading="recordLoading">
        <el-table :data="recordList" style="width: 100%" stripe size="default">
          <el-table-column label="变动时间" width="160">
            <template #default="{ row }">
              <span class="time-text">{{ formatTime(row.create_time) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="流水类型" width="130">
            <template #default="{ row }">
              <el-tag :type="getRecordTypeTag(row)" size="small" effect="light">
                {{ formatRecordType(row) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="变动卡数" width="110">
            <template #default="{ row }">
              <span :class="['amount-text', row.change_amount > 0 ? 'text-plus' : 'text-minus']">
                {{ row.change_amount > 0 ? '+' : '' }}{{ row.change_amount }} 张
              </span>
            </template>
          </el-table-column>
          <el-table-column label="卡片类型" width="100">
            <template #default="{ row }">
              <el-tag :type="row.card_source === 1 ? 'success' : 'warning'" size="small" effect="dark">
                {{ row.card_source === 1 ? '初始' : '补充' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="变动备注" min-width="180" show-overflow-tooltip />
          <el-table-column label="部门流向" width="200" v-if="userRoles.includes('管理员') || userRoles.includes('B级')">
            <template #default="{ row }">
              <span v-if="row.b_org_name || row.c_org_name" class="flow-text">
                <template v-if="row.b_org_name">{{ row.b_org_name }}</template>
                <template v-if="row.b_org_name && row.c_org_name"> → </template>
                <template v-if="row.c_org_name">{{ row.c_org_name }}</template>
              </span>
              <span v-else class="flow-text">-</span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="records-pagination">
        <el-pagination
          v-model:current-page="recordPage"
          v-model:page-size="recordLimit"
          size="small"
          background
          layout="total, prev, pager, next"
          :total="recordTotal"
          @current-change="handleRecordPageChange"
        />
      </div>
    </div>

    <div class="m-b-24"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getBalanceDetail, getRecordList, getUserRole, getCLevelUsers, distributeToC } from '@/api/quality-card'
import { ElMessage } from 'element-plus'
import { TrendCharts } from '@element-plus/icons-vue'

const router = useRouter()
const loading = ref(false)
const displayName = ref(localStorage.getItem('rc_uname') || '')
const userId = ref(localStorage.getItem('rc_uid') || '')
const userRoles = ref([])
const myUserType = ref(3)
const cOrgId = ref(null)
const bOrgId = ref(null)
const bOrgList = ref([])
const cOrgList = ref([])
const selectedBOrgId = ref(null)

const myCard = ref(null)
const recordList = ref([])
const recordTotal = ref(0)
const recordPage = ref(1)
const recordLimit = ref(10)
const recordLoading = ref(false)

const fetchData = async () => {
  loading.value = true
  try {
    // 余额不传 bOrgId，汇总该用户所有卡
    const resBalance = await getBalanceDetail({
      userType: myUserType.value,
      userId: userId.value || 0,
      year: new Date().getFullYear()
    })
    if (resBalance.data) {
      myCard.value = resBalance.data
    }
    await fetchRecords()
  } finally {
    loading.value = false
  }
}

const fetchRecords = async () => {
  recordLoading.value = true
  try {
    const res = await getRecordList({
      userType: myUserType.value,
      userId: userId.value || 0,
      page: recordPage.value,
      size: recordLimit.value
    })
    recordList.value = res.data || []
    recordTotal.value = res.total || 0
  } catch (err) {
    console.error('获取流水失败:', err)
  } finally {
    recordLoading.value = false
  }
}

const handleRecordPageChange = (val) => {
  recordPage.value = val
  fetchRecords()
}

const formatTime = (d) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const formatRecordType = (row) => {
  const typeMap = {
    1: row.change_amount > 0 ? '分配' : '分配转出',
    2: '扣卡消耗',
    3: '退还',
    4: '提醒扣卡',
    5: '提醒事件'
  }
  return typeMap[row.change_type] || (row.change_amount > 0 ? '增加' : '减少')
}

const getRecordTypeTag = (row) => {
  if (row.change_amount > 0) return 'success'
  if (row.change_type === 2) return 'primary'
  if (row.change_type === 4) return 'danger'
  if (row.change_type === 5) return 'warning'
  return 'info'
}

const handleApply = () => router.push('/mobile/quality-card/apply')

// 分卡功能
const showDistribute = ref(false)
const distributeLoading = ref(false)
const distributeFormRef = ref(null)
const cLevelOptions = ref([])
const distributeBOrgId = ref(null)
const distributeBOrgBalance = ref(null)
const distributeForm = ref({ userId: '', amount: 1 })

const fetchCLevelOptions = async () => {
  try {
    const res = await getCLevelUsers({ bOrgId: selectedBOrgId.value })
    if (res.code === 0) {
      cLevelOptions.value = res.data || []
      distributeBOrgId.value = res.bOrgId
    }
  } catch (err) {
    console.error('获取C级人员失败:', err)
  }
}

const onDistributeBOrgChange = () => {
  distributeForm.value.userId = ''
  fetchCLevelOptions()
  fetchDistributeBOrgBalance()
}

const fetchDistributeBOrgBalance = async () => {
  const orgId = selectedBOrgId.value || distributeBOrgId.value
  if (!orgId) { distributeBOrgBalance.value = null; return }
  try {
    const res = await getBalanceDetail({ userType: 3, userId: userId.value, bOrgId: orgId, year: new Date().getFullYear() })
    distributeBOrgBalance.value = res.data || null
  } catch (err) {
    distributeBOrgBalance.value = null
  }
}

const handleDistribute = async () => {
  if (!distributeFormRef.value) return
  await distributeFormRef.value.validate(async (valid) => {
    if (!valid) return
    distributeLoading.value = true
    try {
      const user = cLevelOptions.value.find(o => o.userid === distributeForm.value.userId)
      const res = await distributeToC({
        user_type: 1,
        user_id: distributeForm.value.userId,
        user_name: user?.name || '',
        amount: distributeForm.value.amount,
        b_org_id: distributeBOrgId.value,
        c_org_id: user?.c_org_id || null
      })
      if (res.code === 0) {
        ElMessage.success('分配成功')
        showDistribute.value = false
        fetchData()
      }
    } finally {
      distributeLoading.value = false
    }
  })
}

watch(showDistribute, (val) => {
  if (val) {
    fetchCLevelOptions()
    fetchDistributeBOrgBalance()
  }
})

// 获取角色标签颜色
const getRoleTagType = (role) => {
  const map = {
    '私顾': 'success',
    'B级': 'primary',
    'C级': 'warning',
    '管理员': 'danger'
  }
  return map[role] || 'info'
}

// 获取当前用户角色
const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data && res.data.roles) {
      userRoles.value = res.data.roles
      bOrgList.value = res.data.b_orgs || []
      cOrgList.value = res.data.c_orgs || []
      // 默认选中第一个
      if (bOrgList.value.length > 0) selectedBOrgId.value = bOrgList.value[0].id
    }
    determineUserType()
  } catch (err) {
    console.error('获取用户角色失败:', err)
  }
}

// 根据角色确定 userType（优先级：B级 > C级 > 私顾）
const determineUserType = () => {
  if (userRoles.value.includes('B级')) {
    myUserType.value = 3
  } else if (userRoles.value.includes('C级')) {
    myUserType.value = 1
  } else if (userRoles.value.includes('私顾')) {
    myUserType.value = 2
  }
}

onMounted(async () => {
  await fetchUserRole()
  fetchData()
})
</script>

<style scoped>
.app-container {
  padding: 16px;
  background-color: #f1f5f9;
  min-height: 100vh;
}

.section-title {
  font-size: 14px;
  font-weight: 700;
  color: #64748b;
  margin-bottom: 12px;
  padding-left: 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.user-badge { color: #3b82f6; font-size: 13px; font-weight: 800; }
.balance-details { display: flex; align-items: center; }
.m-r-8 { margin-right: 8px; }

.glass-card {
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.8);
}

.quick-actions { margin: 24px 0; }
.apply-main-btn { 
  width: 100%; 
  height: 54px; 
  font-size: 18px; 
  font-weight: 800; 
  border-radius: 16px;
  box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.3);
}

.m-l-12 { margin-left: 12px; }

.role-info {
  margin: 12px 0;
  padding: 8px 12px;
  background: white;
  border-radius: 12px;
  display: flex;
  flex-wrap: wrap;
}

.m-t-24 { margin-top: 24px; }
.records-section {
  padding: 20px;
  margin-bottom: 24px;
}

.records-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.records-header .title {
  font-size: 16px;
  font-weight: 800;
  color: #1e293b;
}

.total-count-tag {
  font-weight: 600;
}

.records-pagination {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.flow-text { font-size: 13px; color: #475569; font-weight: 500; }

.time-text {
  font-size: 13px;
  color: #475569;
  font-weight: 500;
}

.amount-text {
  font-weight: 800;
  font-size: 15px;
}

.text-plus { color: #10b981; }
.text-minus { color: #ef4444; }

.m-b-24 { margin-bottom: 24px; }
</style>
