<template>
  <div class="page-container">
    <div class="form-card">
      <h4 style="margin-bottom:24px">发起品控卡申请</h4>
      <el-form :model="form" :rules="rules" ref="formRef" label-width="120px" size="default">
        <el-form-item label="持卡主体">
          <div class="self-name-box">{{ form.userName }}</div>
        </el-form-item>
        <el-form-item label="C级部门" v-if="cOrgList.length > 1">
          <el-select v-model="selectedCOrgId" placeholder="选择申请部门" style="width:300px" @change="onCOrgChange">
            <el-option v-for="item in cOrgList" :key="item.id" :label="item.org_name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="当前余额" v-if="currentBalance">
          <div class="balance-box">
            <el-tag type="success">初始: {{ currentBalance.initial_balance || 0 }}</el-tag>
            <el-tag type="warning">补充: {{ currentBalance.supplement_balance || 0 }}</el-tag>
            <span style="margin-left:8px;font-weight:600">总计: {{ (currentBalance.initial_balance || 0) + (currentBalance.supplement_balance || 0) }}</span>
          </div>
        </el-form-item>
        <el-form-item label="投诉等级" prop="applyLevel">
          <div class="level-selector">
            <div v-for="lv in levelOptions" :key="lv.value" :class="['level-option', { active: form.applyLevel === lv.value }]" @click="form.applyLevel = lv.value">
              <div class="level-indicator" :style="{ background: lv.color }">{{ lv.cards }}张</div>
              <div class="level-content">
                <div class="level-title">{{ lv.label }}</div>
                <div class="level-desc">{{ lv.desc }}</div>
              </div>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="事件描述" prop="eventDesc">
          <el-input v-model="form.eventDesc" type="textarea" :rows="4" placeholder="详细描述事件经过..." style="width:500px" />
        </el-form-item>
      </el-form>
      <div style="margin-top:24px;padding-top:16px;border-top:1px solid #f1f5f9">
        <p style="font-size:12px;color:#94a3b8;margin-bottom:12px">提交后将触发企微审批，审批通过后扣除品控卡</p>
        <el-button type="primary" size="large" :loading="submitting" @click="submitForm">提交申请</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getBalanceDetail, getUserRole, apply as applyQualityCard } from '@/api/quality-card'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'

const router = useRouter()
const formRef = ref<FormInstance>()
const submitting = ref(false)
const currentBalance = ref<any>(null)
const userRoles = ref<string[]>([])
const cOrgId = ref<any>(null)
const bOrgId = ref<any>(null)
const cOrgList = ref<any[]>([])
const selectedCOrgId = ref<any>(null)
const selfUserId = ref(localStorage.getItem('rc_uid') || '')
const selfUserName = ref(localStorage.getItem('rc_uname') || '')

const form = ref({ userType: 2, userId: selfUserId.value, userName: selfUserName.value, applyLevel: 2, eventDesc: '' })

const rules: FormRules = {
  applyLevel: [{ required: true, message: '请选择投诉等级', trigger: 'change' }],
  eventDesc: [{ required: true, message: '请输入事件描述', trigger: 'blur' }],
}

const levelOptions = [
  { value: 1, label: '蓝色', cards: 0, desc: '客户首次反馈，无需处理意见', color: '#3b82f6' },
  { value: 2, label: '黄色', cards: 1, desc: '客户要求处理意见，退团退款', color: '#f59e0b' },
  { value: 3, label: '橙色', cards: 2, desc: '涉及违法违规，投诉至政府部门', color: '#f97316' },
  { value: 4, label: '红色', cards: 3, desc: '群体性事件，投诉至法院立案', color: '#ef4444' },
]

const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data?.roles) {
      userRoles.value = res.data.roles
      cOrgList.value = res.data.c_orgs || []
      if (cOrgList.value.length > 0) {
        selectedCOrgId.value = cOrgList.value[0].id
        cOrgId.value = cOrgList.value[0].id
        bOrgId.value = cOrgList.value[0].b_org_id || null
      }
    }
    if (userRoles.value.includes('B级') && !userRoles.value.includes('管理员')) {
      ElMessage.warning('B级不能发起申请')
      router.push('/pc/quality-card')
      return
    }
    if (userRoles.value.includes('C级')) form.value.userType = 1
    else if (userRoles.value.includes('私顾')) form.value.userType = 2
    fetchMyBalance()
  } catch {}
}

const onCOrgChange = (val: any) => {
  cOrgId.value = val
  const selected = cOrgList.value.find((o: any) => o.id === val)
  if (selected) bOrgId.value = selected.b_org_id || null
  fetchMyBalance()
}

const fetchMyBalance = async () => {
  if (!selfUserId.value) return
  try {
    const res = await getBalanceDetail({ userType: form.value.userType, userId: selfUserId.value, cOrgId: cOrgId.value, bOrgId: bOrgId.value, year: new Date().getFullYear() })
    currentBalance.value = res.data
  } catch {}
}

const submitForm = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const res = await applyQualityCard({
      user_type: form.value.userType,
      user_id: form.value.userId,
      user_name: form.value.userName,
      c_org_id: cOrgId.value,
      apply_level: form.value.applyLevel,
      event_desc: form.value.eventDesc,
    })
    if (res.code === 0) {
      ElMessage.success('申请已提交')
      router.push('/pc/quality-card')
    }
  } finally { submitting.value = false }
}

onMounted(fetchUserRole)
</script>

<style scoped>
.page-container { max-width: 800px; margin: 0 auto; padding: 16px 20px; }
.form-card { background: #fff; padding: 32px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); transition: all .2s ease; }
.form-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.form-card .el-form-item { margin-bottom: 22px; }
h4 { font-size: 16px; color: #1e293b; font-weight: 600; border-left: 4px solid var(--qy-primary); padding-left: 8px; margin-bottom: 24px; }
.self-name-box { background: #f1f5f9; padding: 8px 14px; border-radius: 8px; font-weight: 600; color: #334155; display: inline-block; }
.balance-box { display: flex; gap: 8px; align-items: center; background: #f1f5f9; padding: 8px 14px; border-radius: 8px; }
.level-selector { display: flex; flex-direction: column; gap: 8px; max-width: 400px; }
.level-option { display: flex; align-items: center; gap: 12px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; cursor: pointer; transition: all .2s ease; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
.level-option:hover { border-color: #3b82f6; box-shadow: 0 2px 8px rgba(24,144,255,.12); }
.level-option.active { border-color: #3b82f6; background: #eff6ff; box-shadow: 0 2px 8px rgba(24,144,255,.15); }
.level-indicator { min-width: 46px; padding: 6px 10px; border-radius: 8px; color: white; font-size: 12px; font-weight: 800; text-align: center; }
.level-content { flex: 1; }
.level-title { font-size: 14px; font-weight: 700; color: #1e293b; }
.level-desc { font-size: 11px; color: #64748b; margin-top: 2px; }
</style>
