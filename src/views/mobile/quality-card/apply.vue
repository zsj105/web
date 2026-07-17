<template>
  <div class="apply-container">
    <div class="header">
      <el-button icon="Back" circle @click="$router.back()" />
      <span class="title">发起申请</span>
    </div>

    <!-- Step 1: 选择客诉 -->
    <div v-if="step === 1" class="form-card glass-morphism">
      <div class="step-badge">步骤 1/3 - 选择客诉</div>
      <el-form label-position="top">
        <el-form-item label="持卡主体">
          <div class="self-info"><span class="self-name">{{ form.userName }}</span></div>
        </el-form-item>
        <el-form-item label="选择部门" v-if="cOrgList.length > 1">
          <el-select v-model="selectedCOrgId" placeholder="请选择申请部门" style="width:100%" @change="onCOrgChange">
            <el-option v-for="item in cOrgList" :key="item.id" :label="item.org_name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="订单搜索">
          <div class="search-row">
            <el-input v-model="searchKeyword" placeholder="输入订单号或客户姓名" @keyup.enter="handleSearch" />
            <el-button type="primary" @click="handleSearch" :disabled="!searchKeyword.trim()">搜索</el-button>
          </div>
        </el-form-item>
      </el-form>

      <div v-if="searchResults.length > 0" class="result-list">
        <div class="section-label">已有客诉记录</div>
        <div v-for="item in searchResults" :key="item.crm_complaint_id"
          :class="['result-item', { selected: selectedComplaint?.crm_complaint_id === item.crm_complaint_id }]"
          @click="selectComplaint(item)">
          <div class="result-top">
            <span class="badge-order">{{ item.order_no || '无订单' }}</span>
            <span class="result-name">{{ item.customer_info }}</span>
          </div>
          <div class="result-desc">{{ item.complaint_details?.substring(0, 60) }}</div>
        </div>
      </div>

      <div v-if="searched && searchResults.length === 0" class="new-section">
        <div class="section-label">未找到匹配客诉，请填写信息新建</div>
        <el-form label-position="top">
          <el-form-item label="订单编号">
            <el-input v-model="complaintForm.order_no" placeholder="订单编号（选填）" />
          </el-form-item>
          <el-form-item label="客户姓名" :rules="[{ required: true }]">
            <el-input v-model="complaintForm.customer_name" placeholder="请输入客户姓名" />
          </el-form-item>
          <el-form-item label="联系方式">
            <el-input v-model="complaintForm.customer_phone" placeholder="请输入联系方式" />
          </el-form-item>
          <el-form-item label="客诉事由" :rules="[{ required: true }]">
            <el-input v-model="complaintForm.complaint_details" type="textarea" :rows="3" placeholder="详细描述客诉事由" />
          </el-form-item>
        </el-form>
        <el-button type="primary" class="full-btn" @click="confirmComplaint" :disabled="!complaintForm.customer_name || !complaintForm.complaint_details">确认客诉</el-button>
      </div>

      <div v-if="!searched" class="hint-text">请输入订单号搜索已有客诉，或直接填写信息新建</div>

      <div v-if="selectedComplaint || complaintConfirmed" class="step-footer">
        <el-button type="primary" class="full-btn" @click="step = 2">下一步：分摊人员</el-button>
      </div>
    </div>

    <!-- Step 2: 分摊人员 -->
    <div v-if="step === 2" class="form-card glass-morphism">
      <div class="step-badge">步骤 2/3 - 分摊人员</div>
      <el-form label-position="top">
        <el-form-item label="客户姓名">
          <el-input v-model="complaintForm.customer_name" placeholder="请输入客户姓名" />
        </el-form-item>
        <el-form-item label="联系方式">
          <el-input v-model="complaintForm.customer_phone" placeholder="请输入联系方式" />
        </el-form-item>
        <el-form-item label="事件描述">
          <el-input v-model="form.eventDesc" type="textarea" :rows="3" placeholder="详细描述事件经过..." />
        </el-form-item>
        <el-form-item label="费用归属人（可多选）">
          <el-select v-model="selectedUsers" multiple placeholder="选择归属人" style="width:100%">
            <el-option v-for="u in availableUsers" :key="u.userid" :label="u.name" :value="u.userid" />
          </el-select>
        </el-form-item>
        <el-form-item label="已选人数">
          <div class="info-box">{{ selectedUsers.length }} 人</div>
        </el-form-item>
      </el-form>
      <div class="step-footer">
        <el-button class="full-btn" @click="step = 1">上一步</el-button>
        <el-button type="primary" class="full-btn" @click="step = 3" :disabled="selectedUsers.length === 0">下一步：选择等级</el-button>
      </div>
    </div>

    <!-- Step 3: 选择等级 -->
    <div v-if="step === 3" class="form-card glass-morphism">
      <div class="step-badge">步骤 3/3 - 品控等级</div>
      <el-form label-position="top">
        <el-form-item label="持卡主体">
          <div class="self-info"><span class="self-name">{{ form.userName }}</span></div>
        </el-form-item>
        <el-form-item label="费用归属人">
          <div class="info-box">{{ selectedUserNames.join('、') }}</div>
        </el-form-item>
        <el-form-item label="投诉等级">
          <div class="level-selector">
            <div v-for="level in levelOptions" :key="level.value" :class="['level-option', { active: form.applyLevel === level.value }]" @click="form.applyLevel = level.value">
              <div class="level-indicator" :style="{ background: level.color }">{{ level.label }}</div>
              <div class="level-content">
                <div class="level-title">{{ level.label }}</div>
                <div class="level-desc">{{ level.desc }}</div>
                <div class="level-price">{{ level.price }}</div>
              </div>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <div class="step-footer">
        <el-button class="full-btn" @click="step = 2">上一步</el-button>
        <el-button type="primary" class="full-btn" :loading="submitting" @click="submitForm">提交申请</el-button>
      </div>
      <p class="submit-hint">确认提交后，费用将由所选归属人按人数均摊</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getUserRole, apply as applyQualityCard, complaintSearch, createComplaint, getSGUsers, getCLevelUsers } from '@/api/quality-card'
import { ElMessage } from 'element-plus'

const router = useRouter()
const formRef = ref(null)
const submitting = ref(false)
const userRoles = ref([])
const cOrgId = ref(null)
const bOrgId = ref(null)
const cOrgList = ref([])
const selectedCOrgId = ref(null)
const selfUserId = ref(localStorage.getItem('rc_uid') || '')
const selfUserName = ref(localStorage.getItem('rc_uname') || '')

const step = ref(1)
const searchKeyword = ref('')
const searched = ref(false)
const searchResults = ref([])
const selectedComplaint = ref(null)
const complaintConfirmed = ref(false)
const selectedUsers = ref([])
const availableUsers = ref([])
const selectedUserNames = ref([])

const form = ref({ userType: 2, userId: selfUserId.value, userName: selfUserName.value, applyLevel: 2, eventDesc: '' })

const complaintForm = ref({ order_no: '', customer_info: '', complaint_details: '', customer_name: '', customer_phone: '' })

const levelOptions = [
  { value: 2, label: '黄色', desc: '品控部门提供协助处理', price: '¥500/单', color: '#f59e0b' },
  { value: 3, label: '橙色', desc: '品控部门全权主导处理（按时长计费）', price: '¥2,000~3,000/单', color: '#f97316' },
  { value: 4, label: '红色', desc: '品控部门处理升级事件', price: '¥5,000/单', color: '#ef4444' },
]

const displayCustomerInfo = computed(() => {
  if (selectedComplaint.value) return selectedComplaint.value.customer_info || '-'
  return complaintForm.value.customer_info || '-'
})

const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data && res.data.roles) {
      userRoles.value = res.data.roles
      cOrgList.value = res.data.c_orgs || []
      if (cOrgList.value.length > 0) {
        selectedCOrgId.value = cOrgList.value[0].id
        cOrgId.value = cOrgList.value[0].id
        bOrgId.value = cOrgList.value[0].b_org_id || null
      }
    }
    if (userRoles.value.includes('C级')) form.value.userType = 1
    else if (userRoles.value.includes('私顾')) form.value.userType = 2
  } catch {}
}

const fetchUsers = async () => {
  try {
    const [sgRes, clRes] = await Promise.all([getSGUsers(), getCLevelUsers({})])
    const users = []
    if (sgRes.code === 0 && sgRes.data) users.push(...sgRes.data)
    if (clRes.code === 0 && clRes.data) {
      clRes.data.forEach(u => { if (!users.find(x => x.userid === u.userid)) users.push(u) })
    }
    availableUsers.value = users
  } catch {}
}

const onCOrgChange = (val) => {
  cOrgId.value = val
  const selected = cOrgList.value.find(o => o.id === val)
  if (selected) bOrgId.value = selected.b_org_id || null
}

const handleSearch = async () => {
  if (!searchKeyword.value.trim()) return
  searched.value = true
  selectedComplaint.value = null
  complaintConfirmed.value = false
  try {
    const res = await complaintSearch({ search: searchKeyword.value, page: 1, size: 20 })
    if (res.code === 0) searchResults.value = res.data || []
  } catch { searchResults.value = [] }
}

const selectComplaint = (item) => {
  selectedComplaint.value = item
  complaintConfirmed.value = true
  complaintForm.value.order_no = item.order_no || ''
  complaintForm.value.customer_info = item.customer_info || ''
  complaintForm.value.complaint_details = item.complaint_details || ''
  complaintForm.value.customer_name = item.customer_name || ''
  complaintForm.value.customer_phone = item.customer_phone || ''
}

const confirmComplaint = () => {
  if (!complaintForm.value.customer_name || !complaintForm.value.complaint_details) return
  selectedComplaint.value = null
  complaintConfirmed.value = true
}

const getCrmComplaintId = async () => {
  if (selectedComplaint.value?.crm_complaint_id)
    return { id: selectedComplaint.value.crm_complaint_id, isNew: false }
  if (complaintConfirmed.value && complaintForm.value.customer_name) {
    const res = await createComplaint({
      order_no: complaintForm.value.order_no,
      customer_info: (complaintForm.value.customer_name + ' ' + complaintForm.value.customer_phone).trim(),
      complaint_details: complaintForm.value.complaint_details,
      sg_user_id: selfUserId.value,
      sg_user_name: selfUserName.value,
      dpt: '',
      source: ''
    })
    if (res.code === 0 && res.data?.crm_complaint_id)
      return { id: res.data.crm_complaint_id, isNew: true }
    throw new Error(res.msg || '创建客诉失败')
  }
  return null
}

const submitForm = async () => {
  if (form.value.applyLevel < 2) { ElMessage.warning('请选择投诉等级'); return }
  submitting.value = true
  try {
    const crmResult = await getCrmComplaintId()
    const userList = selectedUsers.value.map(id => {
      const u = availableUsers.value.find(x => x.userid === id)
      return { user_id: id, user_name: u ? u.name : id }
    })
    const res = await applyQualityCard({
      user_type: form.value.userType,
      user_id: form.value.userId,
      user_name: form.value.userName,
      apply_level: form.value.applyLevel,
      event_desc: form.value.eventDesc,
      customer_name: complaintForm.value.customer_name,
      customer_phone: complaintForm.value.customer_phone,
      order_no: complaintForm.value.order_no,
      crm_complaint_id: crmResult?.id ?? null,
      is_new_complaint: crmResult?.isNew ?? true,
      user_ids: userList
    })
    if (res.code === 0) { ElMessage.success('申请已提交'); router.push('/mobile/quality-card') }
    else ElMessage.error(res.msg || '提交失败')
  } catch (e) { ElMessage.error(e.message || '提交失败')
  } finally { submitting.value = false }
}

onMounted(() => { fetchUserRole(); fetchUsers() })
</script>

<style scoped>
.apply-container { padding: 12px; background: #f8fafc; min-height: 100vh; }
.header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.title { font-size: 18px; font-weight: 800; color: #1e293b; }
.step-badge { font-size: 12px; color: #2563eb; font-weight: 600; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
.form-card { background: white; border-radius: 16px; padding: 20px; margin-bottom: 12px; }
.self-info { background: #f1f5f9; padding: 10px 16px; border-radius: 8px; }
.self-name { font-size: 14px; font-weight: 700; color: #334155; }
.info-box { background: #f8fafc; padding: 8px 14px; border-radius: 6px; color: #334155; font-size: 13px; }
.search-row { display: flex; gap: 8px; }
.search-row .el-input { flex: 1; }
.hint-text { margin-top: 16px; padding: 12px; background: #f8fafc; border-radius: 8px; color: #94a3b8; font-size: 13px; text-align: center; }
.section-label { font-size: 13px; font-weight: 600; color: #475569; margin: 12px 0 8px; }
.result-list { margin-top: 8px; }
.result-item { padding: 12px; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 8px; cursor: pointer; }
.result-item.selected { border-color: #2563eb; background: #eff6ff; }
.result-top { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.badge-order { background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 11px; color: #475569; font-weight: 600; }
.result-name { font-weight: 600; color: #1e293b; font-size: 14px; }
.result-desc { font-size: 12px; color: #64748b; }
.new-section { margin-top: 16px; padding: 16px; background: #f8fafc; border-radius: 10px; border: 1px dashed #cbd5e1; }
.full-btn { width: 100%; margin-top: 8px; }
.step-footer { margin-top: 20px; display: flex; flex-direction: column; gap: 8px; }
.submit-hint { font-size: 12px; color: #94a3b8; text-align: center; margin-top: 12px; }

.level-selector { display: flex; flex-direction: column; gap: 8px; }
.level-option { display: flex; align-items: center; gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; cursor: pointer; }
.level-option.active { border-color: #3b82f6; background: #eff6ff; }
.level-indicator { min-width: 46px; padding: 8px; border-radius: 8px; color: white; font-size: 12px; font-weight: 800; text-align: center; }
.level-content { flex: 1; }
.level-title { font-size: 14px; font-weight: 700; color: #1e293b; }
.level-desc { font-size: 11px; color: #64748b; }
.level-price { font-size: 14px; font-weight: 800; color: #dc2626; margin-top: 2px; }
.glass-morphism { background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
</style>
