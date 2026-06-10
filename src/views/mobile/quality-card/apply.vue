<template>
  <div class="apply-container">
    <div class="header">
      <el-button icon="Back" circle @click="$router.back()" />
      <span class="title">发起申请</span>
    </div>

    <div class="form-card glass-morphism">
      <el-form :model="form" :rules="rules" ref="formRef" label-position="top">
        <el-form-item label="持卡主体">
          <div class="self-info">
            <span class="self-name">{{ form.userName }}</span>
          </div>
        </el-form-item>

        <el-form-item label="选择部门" v-if="cOrgList.length > 1">
          <el-select v-model="selectedCOrgId" placeholder="请选择申请部门" style="width: 100%" @change="onCOrgChange">
            <el-option v-for="item in cOrgList" :key="item.id" :label="item.org_name" :value="item.id" />
          </el-select>
        </el-form-item>

        <el-form-item label="当前余额" v-if="currentBalance">
          <div class="balance-info">
            <el-tag type="success">初始: {{ currentBalance.initial_balance || 0 }}</el-tag>
            <el-tag type="warning">补充: {{ currentBalance.supplement_balance || 0 }}</el-tag>
            <span class="total-hint">总计: {{ (currentBalance.initial_balance || 0) + (currentBalance.supplement_balance || 0) }}</span>
          </div>
        </el-form-item>

        <el-form-item label="投诉等级" prop="applyLevel">
          <div class="level-selector">
            <div
              v-for="level in levelOptions"
              :key="level.value"
              :class="['level-option', { active: form.applyLevel === level.value }]"
              @click="form.applyLevel = level.value"
            >
              <div class="level-indicator" :style="{ background: level.color }">{{ level.cards }}张</div>
              <div class="level-content">
                <div class="level-title">{{ level.label }}</div>
                <div class="level-desc">{{ level.desc }}</div>
              </div>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="事件描述" prop="eventDesc">
          <el-input v-model="form.eventDesc" type="textarea" :rows="4" placeholder="请详细描述事件经过..." />
        </el-form-item>

        <div class="submit-section">
          <p class="hint">提交后将触发企微审批，通过后品控专员将介入处理</p>
          <el-button type="primary" :loading="submitting" @click="submitForm" class="submit-btn">立即提交申请</el-button>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getBalanceDetail, getUserRole, apply as applyQualityCard } from '@/api/quality-card'
import { ElMessage } from 'element-plus'

const router = useRouter()
const formRef = ref(null)
const submitting = ref(false)
const currentBalance = ref(null)
const userRoles = ref([])
const cOrgId = ref(null)
const bOrgId = ref(null)
const cOrgList = ref([])
const selectedCOrgId = ref(null)
const selfUserId = ref(localStorage.getItem('rc_uid') || '')
const selfUserName = ref(localStorage.getItem('rc_uname') || '')

const form = ref({
  userType: 2,
  userId: selfUserId.value,
  userName: selfUserName.value,
  applyLevel: 2,
  eventDesc: ''
})

const rules = {
  applyLevel: [{ required: true, message: '请选择投诉等级', trigger: 'change' }],
  eventDesc: [{ required: true, message: '请输入事件描述', trigger: 'blur' }]
}

const levelOptions = [
  { value: 1, label: '蓝色', cards: 0, desc: '客户首次反馈，无需处理意见', color: '#3b82f6' },
  { value: 2, label: '黄色', cards: 1, desc: '客户要求处理意见，退团退款', color: '#f59e0b' },
  { value: 3, label: '橙色', cards: 2, desc: '涉及违法违规，投诉至政府部门', color: '#f97316' },
  { value: 4, label: '红色', cards: 3, desc: '群体性事件，投诉至法院立案', color: '#ef4444' }
]

const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data && res.data.roles) {
      userRoles.value = res.data.roles
      cOrgList.value = res.data.c_orgs || []
      bOrgId.value = (cOrgList.value.length > 0 ? cOrgList.value[0].b_org_id : null) || null
      // 默认选中第一个C级部门
      if (cOrgList.value.length > 0) {
        selectedCOrgId.value = cOrgList.value[0].id
        cOrgId.value = cOrgList.value[0].id
      }
    }
    // 角色优先级：B级 > C级 > 私顾，只取最高优先级角色
    if (userRoles.value.includes('B级') && !userRoles.value.includes('管理员')) {
      ElMessage.warning('B级不能发起申请')
      router.push('/mobile/quality-card')
      return
    }
    if (userRoles.value.includes('C级')) {
      form.value.userType = 1
    } else if (userRoles.value.includes('私顾')) {
      form.value.userType = 2
    }
    fetchMyBalance()
  } catch (err) {
    console.error('获取用户角色失败:', err)
  }
}

const onCOrgChange = (val) => {
  cOrgId.value = val
  const selected = cOrgList.value.find(o => o.id === val)
  if (selected) bOrgId.value = selected.b_org_id || null
  fetchMyBalance()
}

const fetchMyBalance = async () => {
  if (!selfUserId.value) return
  try {
    const res = await getBalanceDetail({
      userType: form.value.userType,
      userId: selfUserId.value,
      cOrgId: cOrgId.value,
      bOrgId: bOrgId.value,
      year: new Date().getFullYear()
    })
    currentBalance.value = res.data
  } catch (err) {
    console.error('获取余额失败:', err)
  }
}

const submitForm = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        const res = await applyQualityCard({
          user_type: form.value.userType,
          user_id: form.value.userId,
          user_name: form.value.userName,
          c_org_id: cOrgId.value,
          apply_level: form.value.applyLevel,
          event_desc: form.value.eventDesc
        })
        if (res.code === 0) {
          ElMessage.success('申请已提交，审批通过后将扣除品控卡')
          router.push('/mobile/quality-card')
        }
      } finally {
        submitting.value = false
      }
    }
  })
}

onMounted(() => {
  fetchUserRole()
})
</script>

<style scoped>
.apply-container {
  padding: 12px;
  background: #f8fafc;
  min-height: 100vh;
}

.header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.title {
  font-size: 18px;
  font-weight: 800;
  color: #1e293b;
}

.form-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

.self-info {
  background: #f1f5f9;
  padding: 10px 16px;
  border-radius: 8px;
}
.self-name { font-size: 14px; font-weight: 700; color: #334155; }

.balance-info {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  background: #f1f5f9;
  padding: 12px;
  border-radius: 8px;
}

.total-hint {
  font-size: 14px;
  font-weight: 800;
  color: #475569;
  margin-left: auto;
}

.level-selector {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.level-option {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.level-option:hover {
  border-color: #3b82f6;
}

.level-option.active {
  border-color: #3b82f6;
  background: #eff6ff;
}

.level-indicator {
  min-width: 50px;
  padding: 6px 10px;
  border-radius: 8px;
  color: white;
  font-size: 12px;
  font-weight: 800;
  text-align: center;
}

.level-content {
  flex: 1;
}

.level-title {
  font-size: 14px;
  font-weight: 700;
  color: #1e293b;
}

.level-desc {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.submit-section {
  margin-top: 32px;
}

.hint {
  font-size: 12px;
  color: #94a3b8;
  margin-bottom: 16px;
  text-align: center;
}

.submit-btn {
  width: 100%;
  height: 50px;
  border-radius: 16px;
  font-size: 16px;
  font-weight: 800;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

.glass-morphism {
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}
</style>
