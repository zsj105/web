<template>
  <div class="page-container">
    <div class="form-card">
      <h4>发起品控卡申请</h4>

      <!-- 步骤: 进度指示 -->
      <div class="steps">
        <div :class="['step', { active: step >= 1, done: step > 1 }]"><span class="step-num">1</span> 选择客诉</div>
        <div :class="['step', { active: step >= 2, done: step > 2 }]"><span class="step-num">2</span> 分摊人员</div>
        <div :class="['step', { active: step >= 3, done: step > 3 }]"><span class="step-num">3</span> 品控等级</div>
      </div>

      <!-- Step 1: 搜索/选择客诉 -->
      <div v-show="step === 1" class="step-content">
        <el-form label-width="120px" size="default">
          <el-form-item label="持卡主体">
            <div class="self-name-box">{{ form.userName }}</div>
          </el-form-item>
          <el-form-item label="C级部门" v-if="cOrgList.length > 1">
            <el-select v-model="selectedCOrgId" placeholder="选择申请部门" style="width:300px" @change="onCOrgChange">
              <el-option v-for="item in cOrgList" :key="item.id" :label="item.org_name" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="订单搜索">
            <el-input v-model="searchKeyword" placeholder="输入订单号或客户姓名搜索" style="width:300px" @keyup.enter="handleSearch" />
            <el-button type="primary" style="margin-left:8px" @click="handleSearch">搜索</el-button>
          </el-form-item>
        </el-form>

        <!-- 搜索结果 -->
        <div v-if="searchResults.length > 0" class="result-section">
          <div class="section-title">已有客诉记录</div>
          <div v-for="item in searchResults" :key="item.crm_complaint_id"
            :class="['result-item', { selected: selectedComplaint?.crm_complaint_id === item.crm_complaint_id }]"
            @click="selectComplaint(item)">
            <div class="result-main">
              <span class="order-tag">{{ item.order_no || '无订单' }}</span>
              <span class="customer-info">{{ item.customer_info }}</span>
            </div>
            <div class="result-sub">{{ item.complaint_details?.substring(0, 50) }}</div>
            <div class="result-time">{{ item.create_time?.replace('T', ' ').substring(0, 16) }}</div>
          </div>
        </div>

        <!-- 无结果: 新建 -->
        <div v-if="searched && searchResults.length === 0" class="new-complaint-section">
          <div class="section-title">未找到匹配客诉，请填写信息新建</div>
          <el-form label-width="120px" size="default" :model="complaintForm" :rules="complaintRules" ref="complaintFormRef">
            <el-form-item label="订单编号">
              <el-input v-model="complaintForm.order_no" placeholder="订单编号" style="width:300px" />
            </el-form-item>
            <el-form-item label="客户姓名" prop="customer_name">
              <el-input v-model="complaintForm.customer_name" placeholder="请输入客户姓名" style="width:300px" />
            </el-form-item>
            <el-form-item label="联系方式">
              <el-input v-model="complaintForm.customer_phone" placeholder="请输入联系方式" style="width:300px" />
            </el-form-item>
            <el-form-item label="客诉事由" prop="complaint_details">
              <el-input v-model="complaintForm.complaint_details" type="textarea" :rows="3" placeholder="详细描述客诉事由" style="width:500px" />
            </el-form-item>
          </el-form>
          <el-button type="primary" @click="confirmComplaint" :disabled="!complaintForm.customer_name || !complaintForm.complaint_details">确认客诉</el-button>
        </div>

        <div v-if="!searched" class="step-hint">请输入订单号搜索已有客诉，或直接填写信息新建</div>

        <div class="step-actions" v-if="selectedComplaint || complaintConfirmed">
          <el-button type="primary" @click="step = 2">下一步：分摊人员</el-button>
        </div>
      </div>

      <!-- Step 2: 多人分摊 -->
      <div v-show="step === 2" class="step-content">
        <el-form label-width="120px" size="default">
          <el-form-item label="客户姓名">
            <el-input v-model="complaintForm.customer_name" placeholder="请输入客户姓名" style="width:300px" />
          </el-form-item>
          <el-form-item label="联系方式">
            <el-input v-model="complaintForm.customer_phone" placeholder="请输入联系方式" style="width:300px" />
          </el-form-item>
          <el-form-item label="事件描述" prop="eventDesc">
            <el-input v-model="form.eventDesc" type="textarea" :rows="3" placeholder="详细描述事件经过..." style="width:500px" />
          </el-form-item>
          <el-form-item label="费用归属人">
            <el-select v-model="selectedUsers" multiple placeholder="选择费用归属人（可多选）" style="width:400px" @change="updateUserList">
              <el-option v-for="u in availableUsers" :key="u.userid" :label="u.name" :value="u.userid">
                <span>{{ u.name }}</span>
                <span class="user-type-tag" v-if="u.user_type === 1">C级</span>
                <span class="user-type-tag" v-else-if="u.user_type === 2">私顾</span>
              </el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="已选人数">
            <div class="info-box">{{ selectedUsers.length }} 人</div>
          </el-form-item>
        </el-form>
        <div class="step-actions">
          <el-button @click="step = 1">上一步</el-button>
          <el-button type="primary" @click="step = 3" :disabled="selectedUsers.length === 0">下一步：选择等级</el-button>
        </div>
      </div>

      <!-- Step 3: 选择等级并提交 -->
      <div v-show="step === 3" class="step-content">
        <el-form label-width="120px" size="default">
          <el-form-item label="持卡主体">
            <div class="self-name-box">{{ form.userName }}</div>
          </el-form-item>
          <el-form-item label="费用归属">
            <div class="info-box">{{ selectedUserNames.join('、') }}</div>
          </el-form-item>
          <el-form-item label="投诉等级" prop="applyLevel">
            <div class="level-selector">
              <div v-for="lv in levelOptions" :key="lv.value" :class="['level-option', { active: form.applyLevel === lv.value }]" @click="form.applyLevel = lv.value">
                <div class="level-indicator" :style="{ background: lv.color }">{{ lv.label }}</div>
                <div class="level-content">
                  <div class="level-title">{{ lv.label }}</div>
                  <div class="level-desc">{{ lv.desc }}</div>
                  <div class="level-price">{{ lv.price }}</div>
                </div>
              </div>
            </div>
          </el-form-item>
        </el-form>
        <div style="margin-top:24px;padding-top:16px;border-top:1px solid #f1f5f9">
          <p style="font-size:12px;color:#94a3b8;margin-bottom:12px">确认提交后，费用将由所选归属人按人数均摊</p>
          <el-button @click="step = 2">上一步</el-button>
          <el-button type="primary" size="large" :loading="submitting" @click="submitForm" style="margin-left:12px">提交申请</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { apply as applyQualityCard, complaintSearch, createComplaint, getSGUsers, getCLevelUsers } from '@/api/quality-card'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'
import type { FormInstance, FormRules } from 'element-plus'

const userStore = useUserStore()
const router = useRouter()
const formRef = ref<FormInstance>()
const complaintFormRef = ref<FormInstance>()
const submitting = ref(false)
const userRoles = computed(() => userStore.qcRoles)
const cOrgId = ref<any>(null)
const bOrgId = ref<any>(null)
const cOrgList = ref<any[]>([])
const selectedCOrgId = ref<any>(null)
const selfUserId = ref(localStorage.getItem('rc_uid') || '')
const selfUserName = ref(localStorage.getItem('rc_uname') || '')

const step = ref(1)
const searchKeyword = ref('')
const searched = ref(false)
const searchResults = ref<any[]>([])
const selectedComplaint = ref<any>(null)
const complaintConfirmed = ref(false)
const selectedUsers = ref<string[]>([])
const availableUsers = ref<any[]>([])
const selectedUserNames = ref<string[]>([])

const form = ref({ userType: 2, userId: selfUserId.value, userName: selfUserName.value, applyLevel: 2, eventDesc: '' })

const complaintForm = ref({ order_no: '', customer_info: '', complaint_details: '', customer_name: '', customer_phone: '' })

const complaintRules: FormRules = {
  customer_name: [{ required: true, message: '请输入客户姓名', trigger: 'blur' }],
  complaint_details: [{ required: true, message: '请输入客诉事由', trigger: 'blur' }]
}

const levelOptions = [
  { value: 2, label: '黄色', desc: '品控部门提供协助处理（话术指导、应对策略、赔偿尺度等）', price: '¥500/单', color: '#f59e0b' },
  { value: 3, label: '橙色', desc: '品控部门全权主导处理（按处理时长分档计费）', price: '¥2,000~3,000/单', color: '#f97316' },
  { value: 4, label: '红色', desc: '品控部门处理升级事件（督办件、举报件、诉讼件、群体性事件）', price: '¥5,000/单', color: '#ef4444' },
]

const displayCustomerInfo = computed(() => {
  if (selectedComplaint.value) return selectedComplaint.value.customer_info || '-'
  return complaintForm.value.customer_info || '-'
})

const initOrgs = () => {
  if (userStore.qcOrgs.length > 0) {
    cOrgList.value = userStore.qcOrgs
    selectedCOrgId.value = userStore.qcOrgs[0].id
    cOrgId.value = userStore.qcOrgs[0].id
    bOrgId.value = userStore.qcOrgs[0].b_org_id || null
  }
  if (userRoles.value.includes('C级')) form.value.userType = 1
  else if (userRoles.value.includes('私顾')) form.value.userType = 2
}

const fetchUsers = async () => {
  try {
    const [sgRes, clRes] = await Promise.all([
      getSGUsers(),
      getCLevelUsers({})
    ])
    const users: any[] = []
    if (sgRes.code === 0 && sgRes.data) users.push(...sgRes.data)
    if (clRes.code === 0 && clRes.data) {
      clRes.data.forEach((u: any) => {
        if (!users.find(x => x.userid === u.userid)) users.push(u)
      })
    }
    availableUsers.value = users
  } catch {}
}

const onCOrgChange = (val: any) => {
  cOrgId.value = val
  const selected = cOrgList.value.find((o: any) => o.id === val)
  if (selected) bOrgId.value = selected.b_org_id || null
}

const handleSearch = async () => {
  if (!searchKeyword.value.trim()) return
  searched.value = true
  selectedComplaint.value = null
  complaintConfirmed.value = false
  try {
    const res = await complaintSearch({ search: searchKeyword.value, page: 1, size: 20 })
    if (res.code === 0) {
      searchResults.value = res.data || []
    }
  } catch {
    searchResults.value = []
  }
}

const selectComplaint = (item: any) => {
  selectedComplaint.value = item
  complaintConfirmed.value = true
  complaintForm.value.order_no = item.order_no || ''
  complaintForm.value.customer_info = item.customer_info || ''
  complaintForm.value.complaint_details = item.complaint_details || ''
  complaintForm.value.customer_name = item.customer_name || ''
  complaintForm.value.customer_phone = item.customer_phone || ''
}

const confirmComplaint = () => {
  if (!complaintForm.value.customer_name || !complaintForm.value.complaint_details) {
    ElMessage.warning('请填写客户姓名和客诉事由')
    return
  }
  selectedComplaint.value = null
  complaintConfirmed.value = true
}

const updateUserList = (val: string[]) => {
  selectedUserNames.value = val.map(id => {
    const u = availableUsers.value.find(x => x.userid === id)
    return u ? u.name : id
  })
}

const getCrmComplaintId = async (): Promise<{ id: number; isNew: boolean } | null> => {
  if (selectedComplaint.value?.crm_complaint_id) {
    return { id: selectedComplaint.value.crm_complaint_id, isNew: false }
  }
  if (complaintConfirmed.value && complaintForm.value.customer_name) {
    const res = await createComplaint({
      order_no: complaintForm.value.order_no,
      customer_info: (complaintForm.value.customer_name + ' ' + complaintForm.value.customer_phone).trim(),
      complaint_details: complaintForm.value.complaint_details,
      sg_user_id: selfUserId.value,
      sg_user_name: selfUserName.value,
      dpt: cOrgList.value.find((o: any) => o.id === cOrgId.value)?.org_name || '',
      source: ''
    })
    if (res.code === 0 && res.data?.crm_complaint_id) {
      return { id: res.data.crm_complaint_id, isNew: true }
    }
    throw new Error(res.msg || '创建客诉失败')
  }
  return null
}

const submitForm = async () => {
  if (form.value.applyLevel < 2) {
    ElMessage.warning('请选择投诉等级')
    return
  }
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
    if (res.code === 0) {
      ElMessage.success('申请已提交')
      router.push('/pc/quality-card')
    } else {
      ElMessage.error(res.msg || '提交失败')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '提交失败')
  } finally { submitting.value = false }
}

onMounted(() => { initOrgs(); fetchUsers() })
</script>

<style scoped>
.page-container { max-width: 860px; margin: 0 auto; padding: 16px 20px; }
.form-card { background: #fff; padding: 32px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.form-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
h4 { font-size: 16px; color: #1e293b; font-weight: 600; border-left: 4px solid var(--qy-primary); padding-left: 8px; margin-bottom: 24px; }

.steps { display: flex; gap: 8px; margin-bottom: 32px; }
.step { display: flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 20px; font-size: 13px; font-weight: 500; background: #f1f5f9; color: #94a3b8; }
.step.active { background: #eff6ff; color: #2563eb; }
.step.done { background: #dcfce7; color: #16a34a; }
.step-num { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%; font-size: 11px; font-weight: 700; background: currentColor; color: #fff; }

.step-content { min-height: 200px; }
.step-hint { margin-top: 16px; padding: 12px; background: #f8fafc; border-radius: 8px; color: #94a3b8; font-size: 13px; text-align: center; }
.step-actions { margin-top: 24px; padding-top: 16px; border-top: 1px solid #f1f5f9; display: flex; gap: 12px; }

.self-name-box { background: #f1f5f9; padding: 8px 14px; border-radius: 8px; font-weight: 600; color: #334155; display: inline-block; }
.info-box { background: #f8fafc; padding: 8px 14px; border-radius: 6px; color: #334155; display: inline-block; }

.section-title { font-size: 13px; font-weight: 600; color: #475569; margin: 16px 0 8px; }
.result-section { margin-top: 8px; }
.result-item { padding: 12px; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 8px; cursor: pointer; transition: all .15s; }
.result-item:hover { border-color: #3b82f6; }
.result-item.selected { border-color: #2563eb; background: #eff6ff; }
.result-main { display: flex; align-items: center; gap: 12px; margin-bottom: 4px; }
.order-tag { background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: #475569; font-weight: 600; }
.customer-info { font-weight: 600; color: #1e293b; font-size: 14px; }
.result-sub { font-size: 12px; color: #64748b; margin-bottom: 2px; }
.result-time { font-size: 11px; color: #94a3b8; }

.new-complaint-section { margin-top: 16px; padding: 20px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; }

.user-type-tag { float: right; font-size: 11px; color: #94a3b8; }

.level-selector { display: flex; flex-direction: column; gap: 8px; max-width: 480px; }
.level-option { display: flex; align-items: center; gap: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; cursor: pointer; transition: all .2s ease; }
.level-option:hover { border-color: #3b82f6; box-shadow: 0 2px 8px rgba(24,144,255,.12); }
.level-option.active { border-color: #3b82f6; background: #eff6ff; box-shadow: 0 2px 8px rgba(24,144,255,.15); }
.level-indicator { min-width: 50px; padding: 8px 12px; border-radius: 8px; color: white; font-size: 13px; font-weight: 800; text-align: center; }
.level-content { flex: 1; }
.level-title { font-size: 14px; font-weight: 700; color: #1e293b; }
.level-desc { font-size: 11px; color: #64748b; margin-top: 2px; }
.level-price { font-size: 14px; font-weight: 800; color: #dc2626; margin-top: 2px; }
</style>
