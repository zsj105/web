<template>
  <div class="page-container">
    <div class="search-card">
      <div class="search-row">
        <el-form :inline="true" size="small">
          <el-form-item label="日期范围">
            <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" @change="fetchData" />
          </el-form-item>
        </el-form>
        <el-button v-if="userStore.rcRole === 'manager'" class="apply-btn" size="large" round @click="openApplyDialog">
          <el-icon class="m-r-4"><Plus /></el-icon>
          发起招聘
        </el-button>
      </div>
    </div>

    <div class="table-card">
      <div v-for="(group, date) in groupedRecords" :key="date" style="margin-bottom:20px">
        <h4 style="margin-bottom:8px;font-size:14px;color:#64748b">{{ date }} <small style="color:#94a3b8">共 {{ group.length }} 笔</small></h4>
        <el-table :data="group" stripe size="small" v-loading="loading" empty-text="暂无流水记录">
          <el-table-column label="时间" width="150">
            <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
          </el-table-column>
          <el-table-column label="类型" width="100">
            <template #default="{ row }">
              <el-tag :type="recordTypeTag(row)" size="small">{{ recordTypeText(row) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="变动" width="100">
            <template #default="{ row }">
              <span :class="row.change_amount > 0 ? 'text-green' : 'text-red'">
                {{ row.change_amount > 0 ? '+' : '' }}{{ row.change_amount }} 张
              </span>
            </template>
          </el-table-column>
          <el-table-column label="卡片类型" width="100">
            <template #default="{ row }">
              <el-tag :type="row.card_source === 1 ? 'success' : 'warning'" size="small">
                {{ row.card_source === 1 ? '普通' : '补充' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="leader_name" label="负责人" width="100" />
          <el-table-column prop="remark" label="备注" show-overflow-tooltip />
        </el-table>
      </div>
      <div v-if="!loading && Object.keys(groupedRecords).length === 0" style="text-align:center;padding:60px 0;color:#94a3b8">
        暂无流水记录
      </div>
    </div>

    <el-dialog v-model="applyShow" title="发起招聘需求" width="720px" destroy-on-close align-center @closed="resetApplyForm">
      <el-form :model="applyForm" label-width="100px" label-position="right" :rules="applyRules" ref="applyFormRef" class="apply-form">
        <el-form-item label="招聘部门" prop="dept_id">
          <el-select v-model="applyForm.dept_id" placeholder="请选择您管理的部门" filterable style="width:300px">
            <el-option v-for="d in deptList" :key="d.id" :label="d.dept_name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位名称" prop="position_name">
          <el-input v-model="applyForm.position_name" placeholder="例如：高级前端开发工程师" style="width:400px" />
        </el-form-item>
        <el-form-item label="需求人" prop="demand_user_name">
          <el-select v-model="applyForm.demand_user_name" placeholder="请选择或搜索需求人" filterable style="width:300px">
            <el-option v-for="n in userNames" :key="n" :label="n" :value="n" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位详情" prop="job_detail">
          <el-input v-model="applyForm.job_detail" type="textarea" :rows="4" placeholder="请输入岗位职责、任职要求等..." style="width:560px" />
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
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/store/user'
import { getRecords, getDeptList, getLeaderBalances, getUserNames, applyDemand } from '@/api/resource-card'
import { ElMessage } from 'element-plus'
import { Plus, Calendar, Tickets, Clock } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'

const userStore = useUserStore()
const loading = ref(false)
const records = ref<any[]>([])

const today = new Date()
const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
const fmt = (d: Date) => d.toISOString().split('T')[0]
const dateRange = ref<[string, string]>([fmt(monthAgo), fmt(today)])

const groupedRecords = computed(() => {
  const groups: Record<string, any[]> = {}
  for (const r of records.value) {
    const date = (r.create_time || '').split('T')[0] || '未知日期'
    if (!groups[date]) groups[date] = []
    groups[date].push(r)
  }
  return groups
})

const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const recordTypeText = (row: any) => {
  const map: Record<number, string> = { 1: '发放/归还', 2: '消耗', 3: '罚扣', 4: '退回' }
  return map[row.change_type] || (row.change_amount > 0 ? '增加' : '扣减')
}

const recordTypeTag = (row: any) => {
  if (row.change_amount > 0) return 'success'
  if (row.change_type === 2) return 'primary'
  return 'danger'
}

const fetchData = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { limit: 9999 }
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
  fetchData()
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px; }
.search-card { background: linear-gradient(135deg, #fff8f9 0%, #ffffff 100%); padding: 16px 20px; border-radius: 8px; margin-bottom: 2px; }
.search-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.table-card { background: linear-gradient(135deg, #fff8f9 0%, #ffffff 100%); padding: 16px 20px; border-radius: 8px; --el-table-current-row-bg-color: transparent; }
.table-card :deep(.el-table__header-wrapper th) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%); color: #6a1b4d; font-weight: 600; }
.table-card :deep(.el-table__body tr:hover td) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important; }
.table-card :deep(.el-table__body tr.current-row > td) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important; }
.table-card h4 { font-size: 14px; color: #6a1b4d; font-weight: 600; padding: 8px 12px; background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%); border-radius: 6px; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; border-left: 3px solid var(--qy-primary); }
.table-card h4 small { font-size: 12px; color: #94a3b8; font-weight: 400; }
.text-green { color: #10b981; font-weight: 600; }
.text-red { color: #ef4444; font-weight: 600; }
.text-primary { color: var(--qy-primary); }
.font-bold { font-weight: 700; }

.apply-btn {
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border: none;
  color: #fff;
  font-weight: 600;
  padding: 0 24px;
  height: 40px;
  font-size: 14px;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.35);
  transition: all 0.2s ease;
}
.apply-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(99, 102, 241, 0.5);
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
}
.apply-btn:active {
  transform: translateY(0);
}
.m-r-4 { margin-right: 4px; }

.urgency-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  width: 540px;
}
.urgency-card {
  border: 2px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px 12px;
  text-align: center;
  cursor: pointer;
  background: #f8fafc;
  transition: all 0.2s ease;
  user-select: none;
}
.urgency-card:hover { transform: translateY(-1px); }
.urgency-card .urgency-name {
  font-size: 15px;
  font-weight: 700;
  color: #475569;
  margin-bottom: 4px;
}
.urgency-card .urgency-meta {
  font-size: 12px;
  color: #94a3b8;
}
.urgency-card.lv-1.active { background: linear-gradient(135deg, #10b981, #059669); border-color: #10b981; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35); }
.urgency-card.lv-2.active { background: linear-gradient(135deg, #3b82f6, #2563eb); border-color: #3b82f6; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.35); }
.urgency-card.lv-3.active { background: linear-gradient(135deg, #f59e0b, #d97706); border-color: #f59e0b; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35); }
.urgency-card.lv-4.active { background: linear-gradient(135deg, #ef4444, #dc2626); border-color: #ef4444; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.35); }
.urgency-card.active .urgency-name,
.urgency-card.active .urgency-meta { color: #fff; }

.deadline-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-radius: 10px;
  background: #f8fafc;
  border-left: 4px solid #94a3b8;
  width: 420px;
  transition: all 0.2s ease;
}
.deadline-card .deadline-icon { font-size: 24px; color: #64748b; }
.deadline-card .deadline-date { font-size: 18px; font-weight: 700; color: #1e293b; }
.deadline-card .deadline-week { font-size: 13px; color: #64748b; font-weight: 500; margin-left: 6px; }
.deadline-card .deadline-tip { font-size: 12px; color: #94a3b8; margin-top: 2px; }
.deadline-card.lv-1 { border-left-color: #10b981; background: linear-gradient(90deg, #ecfdf5 0%, #f8fafc 60%); }
.deadline-card.lv-2 { border-left-color: #3b82f6; background: linear-gradient(90deg, #eff6ff 0%, #f8fafc 60%); }
.deadline-card.lv-3 { border-left-color: #f59e0b; background: linear-gradient(90deg, #fffbeb 0%, #f8fafc 60%); }
.deadline-card.lv-4 { border-left-color: #ef4444; background: linear-gradient(90deg, #fef2f2 0%, #f8fafc 60%); }
.deadline-card.lv-1 .deadline-icon { color: #10b981; }
.deadline-card.lv-2 .deadline-icon { color: #3b82f6; }
.deadline-card.lv-3 .deadline-icon { color: #f59e0b; }
.deadline-card.lv-4 .deadline-icon { color: #ef4444; }

.apply-form { padding: 8px 8px 0; }
.apply-form :deep(.el-form-item) { margin-bottom: 26px; }
.apply-form :deep(.el-form-item__label) { font-weight: 500; color: #334155; }

.recruit-row { display: flex; align-items: center; gap: 14px; }
.balance-pill {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 13px;
  color: #475569;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.bp-line { display: flex; align-items: center; gap: 6px; }
.bp-line b { color: #1e293b; font-weight: 700; margin-left: 2px; }
.bp-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.dot-green { background: #10b981; }
.dot-orange { background: #f59e0b; }

.urgency-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  width: 580px;
}
.urgency-card {
  position: relative;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px 8px 16px;
  text-align: center;
  background: #f8fafc;
  transition: all 0.2s ease;
  cursor: pointer;
  user-select: none;
}
.urgency-card:hover { transform: translateY(-1px); }
.urgency-card .dot {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  margin: 0 auto 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
.urgency-card .dot.dot-green { background: #10b981; }
.urgency-card .dot.dot-blue { background: #3b82f6; }
.urgency-card .dot.dot-orange { background: #f59e0b; }
.urgency-card .dot.dot-red { background: #ef4444; }
.urgency-card .urgency-name { font-size: 15px; font-weight: 700; color: #475569; }
.urgency-card .urgency-meta { font-size: 12px; color: #94a3b8; margin-top: 6px; }
.urgency-card.lv-1.active { background: #fff; border-color: #10b981; box-shadow: 0 0 0 1px #10b981 inset, 0 4px 12px rgba(16,185,129,0.18); }
.urgency-card.lv-2.active { background: #fff; border-color: #3b82f6; box-shadow: 0 0 0 1px #3b82f6 inset, 0 4px 12px rgba(59,130,246,0.18); }
.urgency-card.lv-3.active { background: #fff; border-color: #f59e0b; box-shadow: 0 0 0 1px #f59e0b inset, 0 4px 12px rgba(245,158,11,0.18); }
.urgency-card.lv-4.active { background: #fff; border-color: #ef4444; box-shadow: 0 0 0 1px #ef4444 inset, 0 4px 12px rgba(239,68,68,0.18); }
.urgency-card.active .urgency-name { color: #1e293b; }

.summary-strip {
  display: flex;
  align-items: stretch;
  background: #f8fafc;
  border-radius: 12px;
  padding: 22px 16px;
  border: 1px solid #eef2f7;
  margin-top: 8px;
}
.ss-item { flex: 1; text-align: center; padding: 0 8px; }
.ss-icon { font-size: 22px; color: #94a3b8; margin-bottom: 8px; }
.ss-label { font-size: 12px; color: #94a3b8; margin-bottom: 6px; }
.ss-value { font-size: 15px; font-weight: 700; color: #1e293b; }
.ss-value.val-orange { color: #f59e0b; font-size: 20px; }
.ss-value.val-blue { color: #3b82f6; font-size: 14px; }
.ss-week { font-size: 11px; font-weight: 500; color: #64748b; }
.ss-divider { width: 1px; background: #e2e8f0; margin: 8px 0; }

.submit-tip {
  text-align: center;
  color: #94a3b8;
  font-size: 12px;
  margin-top: 20px;
  padding-top: 16px;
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
