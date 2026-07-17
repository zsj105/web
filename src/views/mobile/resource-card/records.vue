<template>
  <div class="page-container">
    <div class="header-card glass-morphism">
      <div class="title">资金池变动流水</div>
      <el-button v-if="userStore.rcRole === 'manager'" type="primary" size="small" round @click="openApplyDialog">发起招聘</el-button>
    </div>

    <div class="search-bar">
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="-"
        start-placeholder="开始"
        end-placeholder="结束"
        size="small"
        class="date-picker"
        @change="fetchRecords"
      />
    </div>

    <div v-loading="loading" class="record-list">
      <div v-for="(group, date) in groupedRecords" :key="date" class="date-group">
        <div class="group-title">{{ date }}</div>
        <div v-for="item in group" :key="item.id" class="record-card">
          <div class="card-main">
            <div class="type-badge" :class="getTypeClass(item.change_type)">
              {{ getTypeText(item.change_type) }}
            </div>
            <div class="info">
              <div class="dept">{{ item.dept_name }}</div>
              <div class="remark">{{ item.remark || '系统自动记录' }}</div>
            </div>
          </div>
          <div class="card-side">
            <div class="amount" :class="item.change_amount > 0 ? 'plus' : 'minus'">
              {{ item.change_amount > 0 ? '+' : '' }}{{ item.change_amount }}
            </div>
            <div class="time">{{ formatTime(item.create_time) }}</div>
          </div>
        </div>
      </div>
      <el-empty v-if="!loading && records.length === 0" description="暂无流水明细" />
    </div>

    <el-dialog v-model="applyShow" title="发起招聘需求" width="92%" destroy-on-close @closed="resetApplyForm">
      <el-form :model="applyForm" label-width="auto" size="default" :rules="applyRules" ref="applyFormRef" class="apply-form">
        <el-form-item label="招聘部门" prop="dept_id">
          <el-select v-model="applyForm.dept_id" placeholder="请选择您管理的部门" filterable style="width:100%">
            <el-option v-for="d in deptList" :key="d.id" :label="d.dept_name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位名称" prop="position_name">
          <el-input v-model="applyForm.position_name" placeholder="例如：高级前端开发工程师" />
        </el-form-item>
        <el-form-item label="需求人" prop="demand_user_name">
          <el-select v-model="applyForm.demand_user_name" placeholder="请选择或搜索需求人" filterable style="width:100%">
            <el-option v-for="n in userNames" :key="n" :label="n" :value="n" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位详情/招聘要求" prop="job_detail">
          <el-input v-model="applyForm.job_detail" type="textarea" :rows="3" placeholder="请输入岗位职责、任职要求等..." />
        </el-form-item>
        <el-form-item label="招聘人数" prop="recruit_count">
          <div class="recruit-row">
            <el-input-number v-model="applyForm.recruit_count" :min="1" :max="20" />
            <div class="balance-pill">
              <div class="bp-line"><span class="bp-dot dot-green"></span>初: <b>{{ myInitialBalance }}</b></div>
              <div class="bp-line"><span class="bp-dot dot-orange"></span>补: <b>{{ mySupplementBalance }}</b></div>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="紧急程度" prop="urgency_level">
          <div class="urgency-grid">
            <div
              v-for="opt in urgencyOptions"
              :key="opt.value"
              class="urgency-card"
              :class="['lv-' + opt.value, { active: applyForm.urgency_level === opt.value }]"
              @click="applyForm.urgency_level = opt.value"
            >
              <div class="dot" :class="'dot-' + opt.dotClass"></div>
              <div class="urgency-name">{{ opt.label }}</div>
              <div class="urgency-meta">{{ cardPerPerson(opt.value) }}张卡 / {{ opt.duration }}</div>
            </div>
          </div>
        </el-form-item>
        <div class="summary-strip">
          <div class="ss-item">
            <el-icon class="ss-icon"><Tickets /></el-icon>
            <div class="ss-label">消耗卡数</div>
            <div class="ss-value val-orange">-{{ totalCardConsumed }} 张</div>
          </div>
          <div class="ss-divider"></div>
          <div class="ss-item">
            <el-icon class="ss-icon"><Clock /></el-icon>
            <div class="ss-label">招聘周期</div>
            <div class="ss-value">{{ deadlineParts.workDays }}工作日</div>
          </div>
          <div class="ss-divider"></div>
          <div class="ss-item">
            <el-icon class="ss-icon"><Calendar /></el-icon>
            <div class="ss-label">预计截止</div>
            <div class="ss-value val-blue">{{ deadlineParts.date }}<span class="ss-week"> ({{ deadlineParts.week }})</span></div>
          </div>
        </div>
        <div class="submit-tip">提交后将触发企微审批，通过后自动扣除卡片（共 {{ applyForm.recruit_count }} 人）</div>
      </el-form>
      <template #footer>
        <el-button type="primary" size="large" :loading="applySubmitting" class="submit-btn" @click="submitApply">立即提交申请</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useUserStore } from '@/store/user'
import { getRecords, getDeptList, getLeaderBalances, getUserNames, applyDemand } from '@/api/resource-card'
import { ElMessage } from 'element-plus'
import { Tickets, Clock, Calendar } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'

const userStore = useUserStore()
const loading = ref(false)
const records = ref([])

const today = new Date()
const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
const fmt = (d: Date) => d.toISOString().split('T')[0]
const dateRange = ref<[string, string]>([fmt(monthAgo), fmt(today)])

const fetchRecords = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = {}
    if (dateRange.value) {
      params.create_time_start = dateRange.value[0]
      params.create_time_end = dateRange.value[1] + ' 23:59:59'
    }
    if (userStore.rcRole === 'manager' && userStore.uid) {
      params.leader_id = userStore.uid
    }
    const res = await getRecords(params)
    records.value = res.data || []
  } finally {
    loading.value = false
  }
}

const groupedRecords = computed(() => {
  const groups = {}
  records.value.forEach(r => {
    const date = r.create_time?.split('T')[0] || ''
    if (!groups[date]) groups[date] = []
    groups[date].push(r)
  })
  return groups
})

const getTypeClass = (t) => {
  const map = { 1: 'bg-green', 2: 'bg-blue', 3: 'bg-orange', 4: 'bg-red' }
  return map[t] || 'bg-gray'
}

const getTypeText = (t) => {
  const map = { 1: '发放', 2: '消耗', 3: '罚扣', 4: '退回' }
  return map[t] || '变动'
}

const formatTime = (d) => d ? d.split('T')[1].substring(0, 5) : ''

const applyShow = ref(false)
const applySubmitting = ref(false)
const applyFormRef = ref<FormInstance>()
const deptList = ref<any[]>([])
const userNames = ref<string[]>([])
const myInitialBalance = ref(0)
const mySupplementBalance = ref(0)

const applyForm = ref({
  dept_id: '',
  position_name: '',
  demand_user_name: '',
  job_detail: '',
  recruit_count: 1,
  urgency_level: 2,
})

const applyRules: FormRules = {
  dept_id: [{ required: true, message: '请选择部门', trigger: 'change' }],
  position_name: [{ required: true, message: '请输入岗位名称', trigger: 'blur' }],
  demand_user_name: [{ required: true, message: '请选择需求人', trigger: 'change' }],
  recruit_count: [{ required: true, message: '请设置招聘人数', trigger: 'blur' }],
  urgency_level: [{ required: true, message: '请选择紧急程度', trigger: 'change' }],
}

const cardPerPerson = (level: number) => ({ 1: 1, 2: 2, 3: 3, 4: 5 }[level] || 1)
const totalCardConsumed = computed(() => cardPerPerson(applyForm.value.urgency_level) * applyForm.value.recruit_count)

const urgencyOptions = [
  { value: 1, label: '缓慢', duration: '4周', dotClass: 'green' },
  { value: 2, label: '正常', duration: '2周', dotClass: 'blue' },
  { value: 3, label: '加急', duration: '1周', dotClass: 'orange' },
  { value: 4, label: '紧急', duration: '3天', dotClass: 'red' },
]

const deadlineParts = computed(() => {
  const daysMap: Record<number, number> = { 1: 20, 2: 10, 3: 5, 4: 3 }
  const workDays = daysMap[applyForm.value.urgency_level] || 10
  const start = new Date()
  let count = 0
  while (count < workDays) {
    start.setDate(start.getDate() + 1)
    if (start.getDay() !== 0 && start.getDay() !== 6) count++
  }
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const month = start.getMonth() + 1
  const day = start.getDate()
  const week = weekdays[start.getDay()]
  return { date: `${month}月${day}日`, week, workDays }
})

const resetApplyForm = () => {
  applyForm.value = { dept_id: '', position_name: '', demand_user_name: '', job_detail: '', recruit_count: 1, urgency_level: 2 }
}

const openApplyDialog = async () => {
  applyShow.value = true
  try {
    const [deptRes, balanceRes, userRes] = await Promise.all([
      getDeptList(),
      getLeaderBalances({ limit: 9999, with_pool_only: true }),
      getUserNames(),
    ])
    deptList.value = (deptRes.data || []).filter((d: any) => d.id)
    userNames.value = (userRes.data || []).filter((n: any) => n)
    const displayName = userStore.uname || ''
    const myPool = (balanceRes.data || []).find((l: any) => l.leader_name === displayName)
    myInitialBalance.value = myPool?.initial_balance ?? 0
    mySupplementBalance.value = myPool?.supplement_balance ?? 0
  } catch (e) {
    console.error('加载申请数据失败', e)
  }
}

const submitApply = async () => {
  const valid = await applyFormRef.value?.validate().catch(() => false)
  if (!valid) return
  const available = myInitialBalance.value + mySupplementBalance.value
  if (totalCardConsumed.value > available) {
    ElMessage.warning(`当前余额不足（可用 ${available} 张，本次消耗 ${totalCardConsumed.value} 张）`)
    return
  }
  applySubmitting.value = true
  try {
    const postData = { ...applyForm.value, card_consumed: totalCardConsumed.value }
    const res = await applyDemand(postData)
    if (res.code === 0 && res.data === '申请成功') {
      ElMessage.success('申请已提交，请留意企微审批通知')
      applyShow.value = false
    } else {
      ElMessage.error(res.data || res.msg || '提交失败')
    }
  } finally {
    applySubmitting.value = false
  }
}

onMounted(() => {
  userStore.fetchRcRole()
  fetchRecords()
})
</script>

<style scoped>
.page-container { padding: 16px; background: #f8fafc; min-height: 100vh; }

.glass-morphism {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid #e2e8f0;
}

.header-card {
  padding: 16px;
  border-radius: 16px;
  margin-bottom: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-card .title { font-size: 18px; font-weight: 800; color: #1e293b; }

.search-bar { background: #fff; padding: 12px 16px; border-radius: 12px; margin-bottom: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
.date-picker { width: 100%; }

.date-group { margin-bottom: 24px; }
.group-title { font-size: 12px; font-weight: 700; color: #94a3b8; margin-bottom: 12px; padding-left: 8px; }

.record-card {
  background: white;
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
}

.card-main { display: flex; align-items: center; gap: 12px; }
.type-badge {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  color: white;
}
.bg-green { background: #22c55e; }
.bg-blue { background: #3b82f6; }
.bg-orange { background: #f59e0b; }
.bg-red { background: #ef4444; }
.bg-gray { background: #94a3b8; }

.info { display: flex; flex-direction: column; gap: 2px; }
.dept { font-size: 14px; font-weight: 700; color: #334155; }
.remark { font-size: 11px; color: #94a3b8; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.card-side { text-align: right; }
.amount { font-size: 18px; font-weight: 800; }
.amount.plus { color: #22c55e; }
.amount.minus { color: #1e293b; }
.time { font-size: 10px; color: #cbd5e1; }

.apply-form { padding: 8px 4px 0; }
.apply-form :deep(.el-form-item) { margin-bottom: 22px; }
.apply-form :deep(.el-form-item__label) { font-weight: 500; color: #334155; }

.recruit-row { display: flex; align-items: center; gap: 12px; width: 100%; flex-wrap: wrap; }
.balance-pill {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  color: #475569;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.bp-line { display: flex; align-items: center; gap: 5px; }
.bp-line b { color: #1e293b; font-weight: 700; margin-left: 2px; }
.bp-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.dot-green { background: #10b981; }
.dot-orange { background: #f59e0b; }

.urgency-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  width: 100%;
}
.urgency-card {
  position: relative;
  border: 2px solid #e2e8f0;
  border-radius: 10px;
  padding: 16px 4px 12px;
  text-align: center;
  background: #f8fafc;
  transition: all 0.2s ease;
}
.urgency-card .dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  margin: 0 auto 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.08);
}
.urgency-card .dot.dot-green { background: #10b981; }
.urgency-card .dot.dot-blue { background: #3b82f6; }
.urgency-card .dot.dot-orange { background: #f59e0b; }
.urgency-card .dot.dot-red { background: #ef4444; }
.urgency-card .urgency-name { font-size: 14px; font-weight: 700; color: #475569; }
.urgency-card .urgency-meta { font-size: 10px; color: #94a3b8; margin-top: 4px; }
.urgency-card.lv-1.active { background: #fff; border-color: #10b981; box-shadow: 0 0 0 1px #10b981 inset, 0 4px 10px rgba(16,185,129,0.18); }
.urgency-card.lv-2.active { background: #fff; border-color: #3b82f6; box-shadow: 0 0 0 1px #3b82f6 inset, 0 4px 10px rgba(59,130,246,0.18); }
.urgency-card.lv-3.active { background: #fff; border-color: #f59e0b; box-shadow: 0 0 0 1px #f59e0b inset, 0 4px 10px rgba(245,158,11,0.18); }
.urgency-card.lv-4.active { background: #fff; border-color: #ef4444; box-shadow: 0 0 0 1px #ef4444 inset, 0 4px 10px rgba(239,68,68,0.18); }
.urgency-card.active .urgency-name { color: #1e293b; }

.summary-strip {
  display: flex;
  align-items: stretch;
  background: #f8fafc;
  border-radius: 12px;
  padding: 18px 10px;
  margin-top: 6px;
  border: 1px solid #eef2f7;
}
.ss-item { flex: 1; text-align: center; padding: 0 4px; }
.ss-icon { font-size: 20px; color: #94a3b8; margin-bottom: 6px; }
.ss-label { font-size: 11px; color: #94a3b8; margin-bottom: 5px; }
.ss-value { font-size: 14px; font-weight: 700; color: #1e293b; }
.ss-value.val-orange { color: #f59e0b; font-size: 18px; }
.ss-value.val-blue { color: #3b82f6; font-size: 13px; }
.ss-week { font-size: 11px; font-weight: 500; color: #64748b; }
.ss-divider { width: 1px; background: #e2e8f0; margin: 6px 0; }

.submit-tip {
  text-align: center;
  color: #94a3b8;
  font-size: 11px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed #e2e8f0;
}

.submit-btn {
  width: 100%;
  height: 48px;
  font-size: 16px;
  font-weight: 700;
  border-radius: 12px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border: none;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.35);
}
.submit-btn:hover {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  box-shadow: 0 6px 16px rgba(59, 130, 246, 0.45);
}
</style>
