<template>
  <div class="page-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h1 class="page-title">招聘队列</h1>
        <span class="record-count" v-if="total > 0">{{ total }} 条记录</span>
      </div>
      <el-button 
        v-if="isHR" 
        type="primary" 
        size="small" 
        @click="handleSyncAllApprovals"
        :loading="syncLoading"
        class="sync-btn"
      >
        <el-icon><Refresh /></el-icon>
        同步
      </el-button>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-input
        v-model="searchSpNo"
        placeholder="🔍 输入审批号搜索..."
        clearable
        size="large"
        style="width: 320px"
        @clear="handleSearch"
        @keyup.enter="handleSearch"
        @input="onSearchInput"
      >
        <template #prefix>
          <el-icon class="search-icon"><Search /></el-icon>
        </template>
      </el-input>
      <el-select
        v-model="searchStatus"
        placeholder="全部状态"
        clearable
        class="status-select"
        @change="handleSearch"
      >
        <el-option label="审批中" :value="0" />
        <el-option label="招聘中" :value="1" />
        <el-option label="已完成" :value="5" />
        <el-option label="已撤回" :value="-1" />
        <el-option label="已驳回" :value="-2" />
        <el-option label="已终止" :value="-10" />
      </el-select>
    </div>

    <!-- 移动端：卡片式列表 -->
    <div v-if="isMobile" class="card-list" v-loading="searchLoading">
      <TransitionGroup name="card-list">
        <div 
          v-for="(item, index) in demands" 
          :key="item.batch_no"
          class="demand-card"
          :class="{ 'is-urgent': countdowns[item.batch_no]?.isUrgent }"
          :style="{ animationDelay: `${index * 0.05}s` }"
        >
          <!-- 卡片头部：批次号 + 状态 -->
          <div class="card-header">
            <div class="batch-info">
              <span class="batch-no">{{ item.batch_no }}</span>
              <span class="batch-round">第{{ item.max_round || 1 }}批</span>
            </div>
            <el-tag :type="statusType(item.status)" size="small" effect="dark">
              {{ statusText(item.status) }}
            </el-tag>
          </div>

          <!-- 卡片主体：关键信息 + 右边信息 -->
          <div class="card-body">
            <div class="body-left">
              <!-- 第一行：岗位 + 紧急程度 -->
              <div class="info-row primary-row">
                <div class="info-item position">
                  <el-icon><Briefcase /></el-icon>
                  <el-tooltip
                    :content="item.job_detail"
                    placement="top"
                    effect="light"
                    popper-class="job-detail-tooltip"
                    :disabled="!item.job_detail"
                  >
                    <span>{{ item.position_name }}</span>
                  </el-tooltip>
                </div>
                <div class="urgency-badge" :class="urgencyClass(item.urgency_level)">
                  {{ urgencyText(item.urgency_level) }}
                </div>
              </div>

              <!-- 第二行：需求人 -->
              <div class="info-row secondary-row">
                <div class="info-item demand-user">
                  <el-icon><User /></el-icon>
                  <span>{{ item.demand_user_name }}</span>
                </div>
                <div class="consume-tags">
                  <template v-if="item.status >= 1 && item.status !== -10">
                    <span class="tag tag-init">初 {{ item.initial_consumed ?? 0 }}</span>
                    <span class="tag tag-supp">补 {{ item.supplement_consumed ?? 0 }}</span>
                  </template>
                  <template v-else-if="item.status === -10">
                    <span class="tag tag-init">已终止</span>
                  </template>
                </div>
              </div>

              <!-- 第三行：时间信息 -->
              <div class="info-row time-row">
                <div class="time-item">
                  <span class="time-label">提交</span>
                  <span class="time-value">{{ formatTime(item.submit_time) }}</span>
                </div>
                <div class="time-item">
                  <span class="time-label">截止</span>
                  <span class="time-value" :class="countdowns[item.batch_no]?.class">
                    {{ countdowns[item.batch_no]?.text }}
                  </span>
                </div>
              </div>

              <!-- 进度指示器 -->
              <div class="progress-section" v-if="item.candidates && item.candidates.length > 0">
                <div class="progress-header">
                  <span class="candidate-count">候选人 {{ item.candidates.filter(visibleCandidate).length }}人</span>
                </div>
                <div class="candidate-list">
                  <div 
                    v-for="c in item.candidates.filter(visibleCandidate).slice(0, 3)" 
                    :key="c.id"
                    class="candidate-item"
                  >
                    <span class="candidate-name">{{ c.candidate_name }}</span>
                    <div class="progress-steps">
                      <span 
                        v-for="step in 3" 
                        :key="step"
                        class="step-dot"
                        :class="{ active: candidateMaxStep(c.status) >= step }"
                      ></span>
                    </div>
                  </div>
                  <span v-if="item.candidates.filter(visibleCandidate).length > 3" class="more-text">
                    +{{ item.candidates.filter(visibleCandidate).length - 3 }}人
                  </span>
                </div>
              </div>
            </div>

            <!-- 右边信息：审批号 + 招聘人数 -->
            <div class="body-right">
              <div class="right-item" v-if="item.sp_no">
                <span class="right-label">审批号</span>
                <span class="right-value">{{ item.sp_no }}</span>
              </div>
              <div class="right-item">
                <span class="right-label">招聘人数</span>
                <span class="right-value">{{ item.recruit_count || 1 }}人</span>
              </div>
            </div>
          </div>

          <!-- 卡片底部：操作按钮 -->
          <div class="card-footer">
            <template v-if="isHR">
              <el-button 
                v-if="item.status >= 1 && !hasActiveCandidates(item)" 
                size="small" 
                type="primary"
                @click="handleSendResumes(item)"
              >
                发简历
              </el-button>
              <el-button 
                v-if="item.status === 1" 
                size="small" 
                type="danger"
                @click="handleCancel(item)"
              >
                撤销
              </el-button>
              <el-button size="small" type="info" @click="showLogs(item)">日志</el-button>
            </template>
            <el-button size="small" @click="viewDetail(item)">详情</el-button>
          </div>
        </div>
      </TransitionGroup>

      <!-- 空状态 -->
      <el-empty 
        v-if="demands.length === 0 && !loading" 
        description="暂无招聘需求" 
        :image-size="120"
      />
    </div>

    <!-- PC端：保留表格 -->
    <div v-else class="table-wrapper" v-loading="searchLoading">
      <el-table :data="demands" size="small" border stripe style="width: 100%" :cell-style="{ padding: '4px 0', textAlign: 'center' }" :header-cell-style="{ textAlign: 'center' }" :row-class-name="getRowClass">
        <el-table-column label="序号" min-width="120" fixed>
          <template #default="{ row }">{{ row.batch_no }}</template>
        </el-table-column>
        <el-table-column label="审批号" min-width="110">
          <template #default="{ row }">
            <span v-if="row.sp_no">{{ row.sp_no }}</span>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column label="目前批次" min-width="65">
          <template #default="{ row }">第{{ row.max_round || 1 }}批</template>
        </el-table-column>
        <el-table-column prop="demand_user_name" label="需求人" min-width="70" />
        <el-table-column label="部门" min-width="80">
          <template #default="{ row }">
            {{ deptMap[row.dept_id] || row.dept_id || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="position_name" label="岗位" min-width="80">
          <template #default="{ row }">
            <el-tooltip
              :content="row.job_detail"
              placement="top"
              effect="light"
              popper-class="job-detail-tooltip"
              :disabled="!row.job_detail"
            >
              <span>{{ row.position_name }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="紧急程度" min-width="70">
          <template #default="{ row }">
            <span class="urgency-badge" :class="urgencyClass(row.urgency_level)">
              {{ urgencyText(row.urgency_level) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="消耗" min-width="65">
          <template #default="{ row }">
            <div v-if="row.status === 0" class="consume-info-pending">
              <el-tag size="small" type="info" effect="plain">待扣:{{ row.card_consumed }}</el-tag>
            </div>
            <div v-else class="consume-info">
              <div class="tag-init">初:{{ row.initial_consumed ?? 0 }}</div>
              <div class="tag-supp">补:{{ row.supplement_consumed ?? 0 }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="提交" min-width="110">
          <template #default="{ row }">{{ formatTime(row.submit_time) }}</template>
        </el-table-column>
        <el-table-column label="通过" min-width="110">
          <template #default="{ row }">{{ formatTime(row.approve_time) }}</template>
        </el-table-column>
        <el-table-column label="期限" min-width="110">
          <template #default="{ row }">{{ formatTime(row.deadline_time) }}</template>
        </el-table-column>

        <el-table-column label="倒计时" min-width="110">
          <template #default="{ row }">
            <span :class="countdowns[row.batch_no]?.class">{{ countdowns[row.batch_no]?.text }}</span>
          </template>
        </el-table-column>

        <el-table-column label="人资简历" min-width="70">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in row.candidates.filter(visibleCandidate)" :key="c.id" :class="getCandidateClass(c.status)">
                {{ c.candidate_name }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="部门通过" min-width="65">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in row.candidates.filter(visibleCandidate)" :key="c.id" :class="candidateMaxStep(c.status) >= 1 ? 'step-passed' : ''">
                {{ candidateMaxStep(c.status) >= 1 ? '✓' : '-' }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="人资已约" min-width="65">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in row.candidates.filter(visibleCandidate)" :key="c.id" :class="candidateMaxStep(c.status) >= 2 ? 'step-passed' : ''">
                {{ candidateMaxStep(c.status) >= 2 ? '✓' : '-' }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="面试通过" min-width="65">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in row.candidates.filter(visibleCandidate)" :key="c.id" :class="candidateMaxStep(c.status) >= 3 ? 'step-passed' : ''">
                {{ candidateMaxStep(c.status) >= 3 ? '✓' : '-' }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="跟进" min-width="55" fixed="right">
          <template #default="{ row }">
            <div class="cell-list">
              <template v-if="isHR && row.candidates && row.candidates.filter(visibleCandidate).length > 0">
                <template v-for="c in row.candidates.filter(visibleCandidate)" :key="c.id">
                  <el-button v-if="row.status !== 5 && (c.status < 3 || c.status === 3)" type="primary" link size="small" @click="handleCandidateProgress(row, c)">跟进</el-button>
                  <span v-else class="empty-text">-</span>
                </template>
              </template>
              <span v-else class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" min-width="70" fixed="right">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small" effect="dark">
              {{ statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" min-width="70" fixed="right">
          <template #default="{ row }">
            <div class="cell-list">
              <el-button v-if="isHR && row.status >= 1 && !hasActiveCandidates(row)" type="primary" link size="small" @click="handleSendResumes(row)">发简历</el-button>
              <el-button v-if="isHR && row.status === 1" type="danger" link size="small" @click="handleCancel(row)">撤销</el-button>
              <el-button v-if="isHR" type="info" link size="small" @click="showLogs(row)">日志</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页 -->
    <div class="pagination-bar" v-if="total > 0">
      <span class="page-total">共 {{ total }} 条</span>
      <div class="page-actions">
        <button class="page-btn" :disabled="currentPage <= 1" @click="currentPage--; fetchData()">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        <button class="page-btn active">{{ currentPage }}</button>
        <button class="page-btn" :disabled="currentPage >= Math.ceil(total / pageSize)" @click="currentPage++; fetchData()">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>
    </div>

    <!-- 发送简历抽屉 -->
    <el-drawer 
      v-model="progressShow" 
      title="发送简历" 
      :size="isMobile ? '95%' : '50%'" 
      destroy-on-close 
      class="mobile-drawer"
    >
      <ProgressForm :row="currentRow" @success="handleSuccess" @cancel="progressShow = false" />
    </el-drawer>

    <!-- 跟进抽屉 -->
    <el-drawer 
      v-model="followUpShow" 
      title="招聘进度跟进" 
      :size="isMobile ? '95%' : '50%'" 
      destroy-on-close 
      class="mobile-drawer"
    >
      <FollowUpForm :row="currentRow" :candidate="currentCandidate" @success="handleSuccess" @cancel="followUpShow = false" />
    </el-drawer>

    <!-- 日志明细抽屉 -->
    <el-drawer
      v-model="logDrawerShow"
      title="跟进日志明细"
      direction="rtl"
      :size="isMobile ? '90%' : '40%'"
      class="log-drawer"
    >
      <div v-loading="logLoading" class="log-timeline">
        <el-timeline>
          <el-timeline-item
            v-for="(log, index) in logs"
            :key="index"
            :timestamp="formatTime(log.create_time)"
            :type="index === 0 ? 'primary' : ''"
          >
            <div class="log-content">
              <div class="log-operator">{{ log.create_name }}</div>
              <div class="log-remark">{{ log.remark }}</div>
            </div>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-if="!logLoading && logs.length === 0" description="暂无操作日志" />
      </div>
    </el-drawer>

    <!-- 招聘需求详情抽屉 -->
    <el-drawer
      v-model="detailShow"
      title="招聘需求详情"
      :size="isMobile ? '100%' : '60%'"
      destroy-on-close
      class="detail-drawer"
    >
      <DemandDetail 
        :row="currentRow" 
        @follow-up="handleDetailFollowUp" 
      />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Briefcase, User, Search } from '@element-plus/icons-vue'
import { getDemands, getDeptList, getDemandLogs, pollApprovals, cancelDemand, updateProgress } from '@/api/resource-card'
import ProgressForm from './modules/ProgressForm.vue'
import FollowUpForm from './modules/FollowUpForm.vue'
import DemandDetail from './modules/DemandDetail.vue'
import { useResponsive } from '@/composables/useResponsive'
import { useUserStore } from '@/store/user'

const { isMobile } = useResponsive()
const userStore = useUserStore()

const uname = localStorage.getItem('rc_uname') || ''
const userInfo = JSON.parse(localStorage.getItem('z_userInfo') || '{}').val || {}
const name = uname || userInfo.user_name || ''

const isHR = computed(() => {
  return localStorage.getItem('rc_role') === 'operator'
})

const route = useRoute()
const loading = ref(false)
const searchLoading = ref(false)
const syncLoading = ref(false)
const demands = ref([])
const searchDept = ref(route.query.dept_id || null)
const searchSpNo = ref('')
const searchStatus = ref<number | null>(null)
const deptMap = ref({})

const logDrawerShow = ref(false)
const logLoading = ref(false)
const logs = ref([])

const progressShow = ref(false)
const followUpShow = ref(false)
const detailShow = ref(false)
const currentRow = ref({})
const currentCandidate = ref(null)

const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

let timer = null
let fetchTimer = null
let searchTimer = null

const countdowns = shallowRef({})

const updateCountdowns = () => {
  const now = new Date()
  const next = {}
  for (const d of demands.value) {
    next[d.batch_no] = {
      text: getDynamicCountdown(d, now),
      class: getCountdownClass(d, now),
      isUrgent: getCountdownClass(d, now).includes('danger')
    }
  }
  countdowns.value = next
}

const onSearchInput = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    handleSearch()
  }, 350)
}

const handleSearch = () => {
  currentPage.value = 1
  searchLoading.value = true
  fetchData()
}

const loadDeptMap = async () => {
  if (Object.keys(deptMap.value).length > 0) return
  try {
    const res = await getDeptList()
    const map = {}
    ;(res.data || []).forEach(d => { map[d.id] = d.dept_name })
    deptMap.value = map
  } catch {}
}

const fetchData = async (silent = false) => {
  if (!silent) loading.value = true
  try {
    const resDem = await getDemands({ dept_id: searchDept.value || '', sp_no: searchSpNo.value || '', status: searchStatus.value, page: currentPage.value, limit: pageSize.value })
    demands.value = resDem.data || []
    total.value = resDem.total || 0
  } finally {
    if (!silent) {
      loading.value = false
      searchLoading.value = false
    }
  }
}

const handleProgress = (row) => {
  currentRow.value = row
  progressShow.value = true
}

const handleSuccess = () => {
  progressShow.value = false
  followUpShow.value = false
  fetchData()
}

const handleSyncAllApprovals = async () => {
  syncLoading.value = true
  try {
    const res = await pollApprovals()
    if (res.code === 0) {
      ElMessage.success('审批状态同步成功')
      fetchData()
    } else {
      ElMessage.error(res.msg || '同步失败')
    }
  } catch (e) {
    ElMessage.error('同步失败')
  } finally {
    syncLoading.value = false
  }
}

const handleSizeChange = () => {
  currentPage.value = 1
  fetchData()
}

const showLogs = async (item) => {
  logDrawerShow.value = true
  logLoading.value = true
  try {
    const res = await getDemandLogs(item.batch_no)
    logs.value = res.data || []
  } finally {
    logLoading.value = false
  }
}

const statusType = (s) => {
  if (s < 0) return 'danger'
  if (s === 0) return 'info'
  if (s === 10) return 'success'
  return 'primary'
}

const statusText = (s) => {
  const map = { 0: '审批中', 1: '招聘中', 10: '已入职', '-1': '已撤回', '-2': '已驳回', '-10': '已终止' }
  return map[s] || '招聘中'
}

const urgencyClass = (level) => {
  const map = { 1: 'urgency-low', 2: 'urgency-medium', 3: 'urgency-high', 4: 'urgency-urgent' }
  return map[level] || 'urgency-medium'
}

const urgencyText = (level) => {
  const map = { 1: '普通', 2: '一般', 3: '紧急', 4: '非常紧急' }
  return map[level] || '一般'
}

const getRowClass = ({ row }) => {
  if (row.is_priority) return 'priority-row'
  return ''
}

const candidateMaxStep = (s) => {
  if (s >= 0) return s
  if (s === -4 || s === -5) return Math.abs(s)
  if (s === -8) return 3
  if (s === -9) return 4
  return 0
}

const getCandidateClass = (status) => {
  if (candidateMaxStep(status) >= 3) return 'candidate-passed'
  return ''
}

const visibleCandidate = (c) => c.status >= 0 || c.status === -4 || c.status === -5 || c.status === -9

const hasActiveCandidates = (row) => {
  if (!row.candidates || row.candidates.length === 0) return false
  return row.candidates.some(visibleCandidate)
}

const handleSendResumes = (row) => {
  currentRow.value = row
  progressShow.value = true
}

const handleCancel = async (row) => {
  try {
    await ElMessageBox.confirm('确定要撤销该招聘需求吗？', '撤销确认', { type: 'warning' })
    const res = await cancelDemand({ batch_no: row.batch_no, remark: '主表撤销' })
    if (res.code === 0) {
      ElMessage.success('撤销成功')
      fetchData()
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('撤销失败')
  }
}

const handleCandidateProgress = (row, candidate) => {
  currentRow.value = row
  currentCandidate.value = candidate
  followUpShow.value = true
}

const handleDetailFollowUp = (candidate) => {
  currentCandidate.value = candidate
  detailShow.value = false
  followUpShow.value = true
}

const viewDetail = (row) => {
  currentRow.value = row
  detailShow.value = true
}

const formatTime = (d) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const getDynamicCountdown = (row, now = new Date()) => {
  if (row.status >= 10) return '已入职'
  if (row.status === 5) return '已完成'
  if (row.status < 0) return '已关闭'
  if (!row.deadline_time) return '-'
  
  const deadline = new Date(row.deadline_time)
  const diff = deadline.getTime() - now.getTime()
  
  if (diff <= 0) return '已截止'
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const secs = Math.floor((diff % (1000 * 60)) / 1000)
  
  if (days > 0) return `${days}天 ${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const getCountdownClass = (row, now = new Date()) => {
  if (row.status === 5) return ''
  if (!row.deadline_time) return ''
  const deadline = new Date(row.deadline_time)
  const diff = deadline.getTime() - now.getTime()
  if (diff <= 0) return 'text-danger fw-bold'
  if (diff < 1000 * 60 * 60 * 24 * 3) return 'text-warning fw-bold'
  return ''
}

onMounted(() => {
  userStore.fetchRcRole()
  loadDeptMap()
  fetchData()
  timer = setInterval(updateCountdowns, 1000)
  fetchTimer = setInterval(() => fetchData(true), 60000)
})
onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (fetchTimer) clearInterval(fetchTimer)
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<style scoped>
.search-bar {
  margin-bottom: 20px;
}
.search-bar :deep(.el-input__wrapper) {
  border-radius: 20px;
  box-shadow: 0 0 0 1px #e2e8f0 inset !important;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #f8fafc 0%, #fff 100%);
}
.search-bar :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #3b82f6 inset !important;
}
.search-bar :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 2px #3b82f6 inset !important;
  background: #fff;
}
.search-bar :deep(.el-input__inner) {
  font-size: 14px;
}
.search-icon {
  font-size: 16px;
  color: #94a3b8;
}
.status-select {
  margin-top: 12px;
  width: 100%;
}
/* 页面容器 */
.page-container { 
  padding: 16px; 
  background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%);
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

/* 页面头部 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 4px;
}

.header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.page-title {
  font-size: 22px;
  font-weight: 800;
  color: #1e293b;
  margin: 0;
}

.record-count {
  font-size: 13px;
  color: #64748b;
  font-weight: 500;
}

.sync-btn {
  border-radius: 20px;
  padding: 8px 16px;
}

/* 卡片列表 */
.card-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
  flex: 1;
  min-height: 0;
}

/* 招聘卡片 */
.demand-card {
  background: white;
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid #e2e8f0;
  transition: all 0.3s ease;
  animation: slideInUp 0.4s ease-out forwards;
  opacity: 0;
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.demand-card:hover {
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.15);
  transform: translateY(-2px);
}

.demand-card.is-urgent {
  border-left: 4px solid #ef4444;
  background: linear-gradient(135deg, #fff 0%, #fef2f2 100%);
}

/* 卡片头部 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px dashed #e2e8f0;
}

.header-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.batch-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.batch-no {
  font-size: 14px;
  font-weight: 800;
  color: #1e293b;
  font-family: 'SF Mono', Monaco, 'Courier New', monospace;
}

.batch-round {
  font-size: 11px;
  color: #64748b;
  font-weight: 600;
}

.right-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-end;
}

.right-item {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.right-label {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 600;
}

.right-value {
  font-size: 14px;
  font-weight: 700;
  color: #3b82f6;
}

/* 卡片主体 */
.card-body {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.body-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.body-right {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
  flex-shrink: 0;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.primary-row {
  justify-content: space-between;
  gap: 8px;
}

.secondary-row {
  justify-content: space-between;
  gap: 8px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #475569;
}

.info-item .el-icon {
  color: #94a3b8;
  font-size: 13px;
}

.info-item.position {
  font-weight: 600;
  color: #1e293b;
  font-size: 14px;
  flex: 1;
  min-width: 0;
}

.info-item.position span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-item.demand-user {
  font-size: 12px;
  color: #64748b;
  flex-shrink: 0;
}

/* 紧急程度徽章 */
.urgency-badge {
  padding: 2px 6px;
  border-radius: 8px;
  font-size: 10px;
  font-weight: 600;
  flex-shrink: 0;
}

.urgency-low {
  background: #f0fdf4;
  color: #22c55e;
}

.urgency-medium {
  background: #eff6ff;
  color: #3b82f6;
}

.urgency-high {
  background: #fff7ed;
  color: #f97316;
}

.urgency-urgent {
  background: #fef2f2;
  color: #ef4444;
}

/* 消耗标签 */
.consume-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.consume-tags .tag {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.consume-tags .tag-init {
  background: #ecfdf5;
  color: #059669;
}

.consume-tags .tag-supp {
  background: #fffbeb;
  color: #d97706;
}

.consume-tags .pending-tag {
  background: #f1f5f9;
  color: #64748b;
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
}

/* 时间信息 */
.time-row {
  display: flex;
  gap: 16px;
}

.time-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.time-label {
  font-size: 10px;
  color: #94a3b8;
  text-transform: uppercase;
  font-weight: 600;
}

.time-value {
  font-size: 12px;
  color: #475569;
  font-weight: 600;
}

/* 进度指示器 */
.progress-section {
  background: #f8fafc;
  border-radius: 10px;
  padding: 10px 12px;
  margin-top: 4px;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.candidate-count {
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.candidate-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.candidate-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
}

.candidate-name {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}

.progress-steps {
  display: flex;
  gap: 4px;
}

.step-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e2e8f0;
  transition: all 0.3s ease;
}

.step-dot.active {
  background: #22c55e;
  box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.2);
}

.more-text {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 600;
  padding: 4px 0;
}

/* 卡片底部 */
.card-footer {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #e2e8f0;
  justify-content: flex-end;
}

.card-footer .el-button {
  border-radius: 20px;
  font-weight: 600;
}

/* 卡片列表动画 */
.card-list-enter-active,
.card-list-leave-active {
  transition: all 0.3s ease;
}

.card-list-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.card-list-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.card-list-move {
  transition: transform 0.3s ease;
}

/* PC端表格 */
.table-wrapper { 
  background: white; 
  padding: 4px; 
  overflow: auto;
  border-radius: 16px;
  flex: 1;
  min-height: 0;
}

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-top: 24px;
  padding: 12px 0;
}

.page-total {
  font-size: 13px;
  color: #64748b;
}

.page-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.page-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: white;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.page-btn:hover:not(:disabled) {
  border-color: #3b82f6;
  color: #3b82f6;
}

.page-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.page-btn.active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border-color: transparent;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.25);
}

/* 表格内样式 */
:deep(.el-table) {
  font-size: 12px;
}

:deep(.el-table .cell) {
  padding: 0 4px;
  white-space: nowrap;
}

.cell-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.cell-list span {
  display: block;
  line-height: 1.6;
  height: 19px;
}

.cell-list :deep(.el-button) {
  display: block;
  padding: 0;
  height: 19px;
  min-height: 0;
  line-height: 19px;
  font-size: 12px;
  border: 0 none;
}

.empty-text {
  color: #cbd5e1;
}

.candidate-rejected {
  color: #ef4444;
  text-decoration: line-through;
}

.candidate-passed {
  color: #22c55e;
  font-weight: 600;
}

.step-passed {
  color: #22c55e;
  font-weight: 700;
  font-size: 14px;
}

.consume-info-pending { display: flex; justify-content: center; }

.consume-info { 
  display: flex; 
  flex-direction: column; 
  gap: 2px; 
  align-items: center;
}

.tag-init { font-size: 11px; color: #10b981; font-weight: 800; }
.tag-supp { font-size: 11px; color: #f59e0b; font-weight: 800; }

.text-danger { color: #ef4444; }
.text-warning { color: #f59e0b; }
.fw-bold { font-weight: 800; }

:deep(.priority-row) {
  background-color: #fef2f2 !important;
}

:deep(.priority-row:hover > td) {
  background-color: #fee2e2 !important;
}

/* 日志抽屉 */
.log-timeline { padding: 20px; }
.log-content { background: #f8fafc; padding: 10px; border-radius: 8px; }
.log-operator { display: inline-block; font-size: 13px; font-weight: 600; color: #f472b6; background: #fdf2f8; padding: 2px 10px; border-radius: 10px; margin-bottom: 6px; }
.log-remark { font-size: 12px; color: #64748b; line-height: 1.4; }

  /* 响应式 */
  @media (max-width: 768px) {
  .page-container { padding: 12px; }
  
  .demand-card {
    padding: 14px;
    border-radius: 14px;
  }
  
  .card-header {
    margin-bottom: 10px;
    padding-bottom: 10px;
  }
  
  .info-row.primary-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
}
</style>

<style>
.job-detail-tooltip {
  max-width: 400px;
  white-space: pre-wrap;
  line-height: 1.6;
  font-size: 12px;
}
</style>
