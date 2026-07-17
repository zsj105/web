<template>
  <div class="page-container">
    <div class="search-card">
      <el-form :inline="true" size="small" class="search-form">
        <el-form-item label="审批号">
          <el-input
            v-model="searchSpNo"
            placeholder="请输入审批号"
            clearable
            class="search-input"
            @input="onSearchInput"
            @clear="onSearchInput"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-form-item label="部门">
          <el-select
            v-model="searchDeptId"
            placeholder="全部部门"
            clearable
            filterable
            class="search-select"
            @change="fetchData"
          >
            <el-option v-for="d in deptList" :key="d.id" :label="d.dept_name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="searchStatus"
            placeholder="全部状态"
            clearable
            class="search-select"
            @change="fetchData"
          >
            <el-option label="待审批" :value="0" />
            <el-option label="招聘中" :value="1" />
            <el-option label="已完成" :value="5" />
            <el-option label="已撤回" :value="-1" />
            <el-option label="已驳回" :value="-2" />
            <el-option label="已终止" :value="-10" />
          </el-select>
        </el-form-item>
        <div class="search-spacer" />
        <el-button
          v-if="userStore.rcRole === 'operator'"
          class="sync-btn"
          :icon="Refresh"
          :loading="syncLoading"
          @click="handleSync"
        >
          同步审批
        </el-button>
      </el-form>
    </div>

    <div class="table-card">
      <el-table
        :data="demands"
        size="small"
        border
        stripe
        v-loading="loading"
        empty-text="暂无需求"
        :cell-style="{ padding: '4px 0', textAlign: 'center' }"
        :header-cell-style="{ textAlign: 'center' }"
        :row-class-name="getRowClass"
        class="fill-table"
      >
        <el-table-column label="序号" min-width="120" fixed>
          <template #default="{ row }">{{ row.batch_no }}</template>
        </el-table-column>
        <el-table-column label="审批号" min-width="110">
          <template #default="{ row }">
            <span v-if="row.sp_no">{{ row.sp_no }}</span>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column label="招聘人数" width="70" align="center" prop="recruit_count">
          <template #default="{ row }">
            {{ row.recruit_count || 1 }}人
          </template>
        </el-table-column>
        <el-table-column label="目前批次" min-width="65">
          <template #default="{ row }">第{{ row.max_round || 1 }}批</template>
        </el-table-column>
        <el-table-column prop="demand_user_name" label="需求人" min-width="70" />
        <el-table-column label="部门" min-width="80" show-overflow-tooltip>
          <template #default="{ row }">
            {{ deptMap[row.dept_id] || row.dept_name || row.dept_id || '-' }}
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
              <el-tag size="small" type="info" effect="plain">待扣:{{ row.card_consumed ?? 0 }}</el-tag>
            </div>
            <div v-else-if="row.status === -10" class="consume-info">
              <el-tag size="small" type="danger" effect="plain">已终止</el-tag>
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
            <span class="countdown-pill" :class="getCountdownClass(row)">
              <el-icon class="cd-icon"><Clock /></el-icon>
              <template v-if="getCountdownParts(row)">
                <span class="cd-main">{{ getCountdownParts(row).main }}</span>
                <span class="cd-sub">{{ getCountdownParts(row).sub }}</span>
              </template>
              <template v-else>
                <span>-</span>
              </template>
            </span>
          </template>
        </el-table-column>
        <el-table-column label="人资简历" min-width="70">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in (row.candidates || []).filter(visibleCandidate)" :key="c.id" :class="getCandidateClass(c.status)">
                {{ c.candidate_name }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="部门通过" min-width="65">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in (row.candidates || []).filter(visibleCandidate)" :key="c.id" :class="candidateMaxStep(c.status) >= 1 ? 'step-passed' : ''">
                {{ candidateMaxStep(c.status) >= 1 ? '✓' : '-' }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="人资已约" min-width="65">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in (row.candidates || []).filter(visibleCandidate)" :key="c.id" :class="candidateMaxStep(c.status) >= 2 ? 'step-passed' : ''">
                {{ candidateMaxStep(c.status) >= 2 ? '✓' : '-' }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="面试通过" min-width="65">
          <template #default="{ row }">
            <div class="cell-list">
              <span v-for="c in (row.candidates || []).filter(visibleCandidate)" :key="c.id" :class="candidateMaxStep(c.status) >= 3 ? 'step-passed' : ''">
                {{ candidateMaxStep(c.status) >= 3 ? '✓' : '-' }}
              </span>
              <span v-if="!row.candidates || row.candidates.filter(visibleCandidate).length === 0" class="empty-text">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column v-if="isHR" label="跟进" min-width="55" fixed="right">
          <template #default="{ row }">
            <div class="cell-list">
              <template v-if="row.candidates && row.candidates.filter(visibleCandidate).length > 0">
                <template v-for="c in row.candidates.filter(visibleCandidate)" :key="c.id">
                  <el-button v-if="row.status !== 5 && (c.status < 3 || c.status === 3)" type="primary" link size="small" @click="showCandidateFollow(row, c)">跟进</el-button>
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
        <el-table-column v-if="isHR" label="操作" min-width="70" fixed="right">
          <template #default="{ row }">
            <div class="cell-list">
              <el-button v-if="row.status >= 1 && !hasActiveCandidates(row)" type="primary" link size="small" @click="handleSendResumes(row)">发简历</el-button>
              <el-button v-if="row.status === 1" type="danger" link size="small" @click="handleCancel(row)">撤销</el-button>
              <el-button type="info" link size="small" @click="showLogs(row)">日志</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          background
          layout="total, prev, pager, next, sizes"
          :total="total"
          :page-sizes="[10, 20, 50]"
          @current-change="fetchData"
          @size-change="fetchData"
        />
      </div>
    </div>

    <el-dialog v-model="logShow" title="操作日志" width="600px" destroy-on-close>
      <el-timeline v-loading="logLoading">
        <el-timeline-item v-for="log in logs" :key="log.id" :timestamp="formatTime(log.create_time)">
          <div>{{ log.create_name }} <el-tag :type="statusType(log.new_status)" size="small">{{ statusText(log.new_status) }}</el-tag></div>
          <div v-if="log.remark" style="color:#64748b;font-size:12px;margin-top:4px">{{ log.remark }}</div>
        </el-timeline-item>
        <div v-if="!logLoading && logs.length === 0" style="text-align:center;color:#94a3b8;padding:40px 0">暂无日志</div>
      </el-timeline>
    </el-dialog>

    <el-dialog v-model="progressShow" title="发送简历" width="520px" destroy-on-close>
      <div v-if="progressRow" class="progress-form">
        <div class="progress-banner">
          <div class="pos">{{ progressRow.position_name }}</div>
          <div class="batch">{{ progressRow.batch_no }}</div>
          <div class="round">本次发送：第{{ progressNextRound }}轮</div>
          <div class="reject-stats">
            <span>简历不通过: <b class="reject-num">{{ progressRow.resume_fail_count ?? 0 }}</b> 次</span>
            <span class="divider">|</span>
            <span>面试不通过: <b class="reject-num">{{ progressRow.interview_fail_count ?? 0 }}</b> 次</span>
          </div>
        </div>
        <div class="candidates-box">
          <div class="candidates-header">
            <span>候选人列表</span>
            <el-button type="primary" link size="small" @click="addCandidate">+ 添加候选人</el-button>
          </div>
          <div v-for="(c, i) in progressCandidates" :key="i" class="candidate-item">
            <el-input v-model="c.candidate_name" placeholder="候选人姓名" style="flex:1" />
            <el-button type="danger" link @click="removeCandidate(i)" :disabled="progressCandidates.length <= 1">删除</el-button>
          </div>
        </div>
        <el-form label-position="top">
          <el-form-item label="跟进备注">
            <el-input v-model="progressRemark" type="textarea" :rows="3" placeholder="填写本次跟进的补充说明" />
          </el-form-item>
        </el-form>
        <div class="progress-footer">
          <el-button @click="progressShow = false">取消</el-button>
          <el-button type="primary" :loading="progressLoading" @click="submitProgress">发送简历</el-button>
        </div>
      </div>
    </el-dialog>

    <el-drawer v-model="followShow" title="招聘进度跟进" size="520px" destroy-on-close>
      <div v-if="followRow" class="follow-drawer">
        <div class="info-banner">
          <div class="pos">{{ followRow.position_name }}</div>
          <div class="batch">批次号: {{ followRow.batch_no }}</div>
          <div class="reject-stats">
            <span>简历不通过: <b class="reject-num">{{ followRow.resume_fail_count ?? 0 }}</b> 次</span>
            <span class="divider">|</span>
            <span>面试不通过: <b class="reject-num">{{ followRow.interview_fail_count ?? 0 }}</b> 次</span>
          </div>
        </div>

        <div class="candidate-box">
          <span class="candidate-label">当前候选人</span>
          <span class="candidate-name">{{ followCandidate?.candidate_name || '-' }}</span>
          <span class="candidate-round">第 {{ followCandidate?.round || 1 }} 轮</span>
        </div>

        <div class="form-label">更新进度</div>
        <div class="action-buttons">
          <button class="action-btn pass" :class="{ active: followAction === 'pass' }" @click="followAction = 'pass'">{{ followPassLabel }}</button>
          <button class="action-btn fail" :class="{ active: followAction === 'fail' }" @click="followAction = 'fail'" v-if="followShowFail">{{ followFailLabel }}</button>
          <button class="action-btn abandon" :class="{ active: followAction === 'abandon' }" @click="followAction = 'abandon'" v-if="followShowAbandon">{{ followAbandonLabel }}</button>
        </div>

        <div class="form-label">跟进备注</div>
        <el-input v-model="followRemark" type="textarea" :rows="3" placeholder="选填, 补充说明本次跟进情况" />

        <div class="footer-actions">
          <el-button class="cancel-btn" @click="followShow = false">取消</el-button>
          <el-button type="primary" class="save-btn" :loading="followLoading" @click="submitFollow">保存跟进</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useUserStore } from '@/store/user'
import { getDemands, getDemandLogs, pollApprovals, cancelDemand, updateProgress, getDeptList } from '@/api/resource-card'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Clock, Search, Refresh } from '@element-plus/icons-vue'

const userStore = useUserStore()

const loading = ref(false)
const demands = ref<any[]>([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const searchKeyword = ref('')
const searchSpNo = ref('')
const searchDeptId = ref<string | null>(null)
const searchStatus = ref<number | null>(null)
let countdownTimer: ReturnType<typeof setInterval> | null = null
let fetchTimer: ReturnType<typeof setInterval> | null = null

const deptMap = ref<Record<string, string>>({})
const deptList = ref<any[]>([])
const isHR = computed(() => userStore.rcRole === 'operator')

const logShow = ref(false)
const logLoading = ref(false)
const logs = ref<any[]>([])
const followShow = ref(false)
const followLoading = ref(false)
const followRow = ref<any>(null)
const followCandidate = ref<any>(null)
const followAction = ref<'pass' | 'fail' | 'abandon'>('pass')
const followRemark = ref('')

const followPassLabel = computed(() => {
  if (!followCandidate.value) return '简历通过'
  const s = followCandidate.value.status
  if (s === 0) return '简历通过'
  if (s === 1) return '约面成功'
  if (s === 2) return '面试通过'
  return '简历通过'
})

const followFailLabel = computed(() => {
  if (!followCandidate.value) return '简历不通过'
  const s = followCandidate.value.status
  if (s === 0) return '简历不通过'
  if (s === 1) return '约面失败'
  if (s === 2) return '面试不通过'
  return '简历不通过'
})

const followAbandonLabel = computed(() => {
  const s = followCandidate.value?.status
  if (s === 3) return '放弃入岗'
  return '放弃'
})

const followShowFail = computed(() => {
  const s = followCandidate.value?.status
  return s === 0 || s === 1 || s === 2
})

// 邀约面试(s=2)可放弃面试，面试通过(s=3)可放弃入岗
const followShowAbandon = computed(() => {
  const s = followCandidate.value?.status
  return s === 2 || s === 3
})

const rejectCount = (kind: 'resume' | 'interview') => {
  if (!followRow.value) return 0
  return kind === 'resume' ? (followRow.value.resume_fail_count ?? 0) : (followRow.value.interview_fail_count ?? 0)
}

const progressShow = ref(false)
const progressLoading = ref(false)
const progressRow = ref<any>(null)
const progressCandidates = ref([{ candidate_name: '' }])
const progressRemark = ref('')
const progressNextRound = computed(() => (progressRow.value?.max_round || 0) + 1)

const syncLoading = ref(false)
let searchTimer: ReturnType<typeof setTimeout> | null = null
const onSearchInput = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    fetchData()
  }, 400)
}

const statusText = (s: number) => {
  const map: Record<number, string> = { 0: '审批中', 1: '招聘中', 5: '已完成', 10: '已入职', '-1': '已撤回', '-2': '已驳回', '-10': '已终止' }
  return map[s] || '招聘中'
}
const statusType = (s: number) => {
  if (s >= 10) return 'success'
  if (s === 5) return 'success'
  if (s < 0) return 'danger'
  if (s === 0) return 'info'
  return 'primary'
}
const urgencyClass = (level: number) => {
  const map: Record<number, string> = { 1: 'urgency-low', 2: 'urgency-medium', 3: 'urgency-high', 4: 'urgency-urgent' }
  return map[level] || 'urgency-medium'
}
const urgencyText = (level: number) => {
  const map: Record<number, string> = { 1: '普通', 2: '一般', 3: '紧急', 4: '非常紧急' }
  return map[level] || '一般'
}
const getRowClass = ({ row }: { row: any }) => {
  if (row.is_priority) return 'priority-row'
  return ''
}
const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const candidateMaxStep = (s: number) => {
  if (s >= 0) return s
  if (s === -4 || s === -5) return Math.abs(s)
  if (s === -8) return 3
  if (s === -9) return 4
  return 0
}

const getCandidateClass = (status: number) => {
  if (candidateMaxStep(status) >= 3) return 'candidate-passed'
  return ''
}

const visibleCandidate = (c: any) => c.status >= 0 || c.status === -4 || c.status === -5 || c.status === -9

const hasActiveCandidates = (row: any) => {
  if (!row.candidates || row.candidates.length === 0) return false
  return row.candidates.some(visibleCandidate)
}

const getCountdownParts = (row: any) => {
  if (row.status >= 10) return { main: '已入职', sub: '' }
  if (row.status === 5) return { main: '已完成', sub: '' }
  if (row.status < 0) return { main: '已关闭', sub: '' }
  if (!row.deadline_time || row.deadline_time.startsWith('0001')) return null
  const diff = new Date(row.deadline_time).getTime() - Date.now()
  if (diff <= 0) return { main: '已超期', sub: '' }
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const mins = Math.floor((diff % 3600000) / 60000)
  const pad = (n: number) => String(n).padStart(2, '0')
  if (days >= 1) return { main: `${days}天 ${pad(hours)}:${pad(mins)}`, sub: '' }
  if (hours >= 1) return { main: `${pad(hours)}:${pad(mins)}`, sub: '' }
  return { main: `00:${pad(mins)}`, sub: '' }
}
const getCountdownClass = (row: any) => {
  if (row.status === 5) return 'cd-completed'
  if (!row.deadline_time || row.deadline_time.startsWith('0001')) return 'cd-empty'
  if (row.status >= 10) return 'cd-done'
  if (row.status < 0) return 'cd-closed'
  const diff = new Date(row.deadline_time).getTime() - Date.now()
  if (diff <= 0) return 'cd-expired'
  if (diff < 86400000 * 3) return 'cd-danger'
  if (diff < 86400000 * 7) return 'cd-warning'
  return 'cd-normal'
}

const showCandidateFollow = (demand: any, candidate: any) => {
  followRow.value = demand
  followCandidate.value = candidate
  followAction.value = 'pass'
  followRemark.value = ''
  followShow.value = true
}

const fetchData = async (silent = false) => {
  if (!silent) loading.value = true
  try {
    const params: Record<string, any> = { page: page.value, limit: pageSize.value }
    if (searchSpNo.value) params.sp_no = searchSpNo.value
    if (searchDeptId.value) params.dept_id = searchDeptId.value
    if (searchStatus.value !== null) params.status = searchStatus.value
    const res = await getDemands(params)
    demands.value = res.data || []
    total.value = res.total || 0
  } finally {
    if (!silent) loading.value = false
  }
}

const handleSync = async () => {
  syncLoading.value = true
  try {
    const res = await pollApprovals()
    if (res.code === 0) {
      ElMessage.success('审批同步完成')
      fetchData()
    }
  } catch {
    ElMessage.error('同步失败')
  } finally {
    syncLoading.value = false
  }
}

const showLogs = async (row: any) => {
  logShow.value = true
  logLoading.value = true
  logs.value = []
  try {
    const res = await getDemandLogs(row.batch_no)
    logs.value = res.data || []
  } finally {
    logLoading.value = false
  }
}

const handleSendResumes = (row: any) => {
  progressRow.value = row
  progressCandidates.value = [{ candidate_name: '' }]
  progressRemark.value = ''
  progressShow.value = true
}

const addCandidate = () => {
  progressCandidates.value.push({ candidate_name: '' })
}
const removeCandidate = (i: number) => {
  if (progressCandidates.value.length > 1)
    progressCandidates.value.splice(i, 1)
}

const submitProgress = async () => {
  const valid = progressCandidates.value.filter(c => c.candidate_name)
  if (valid.length === 0) {
    ElMessage.warning('请至少填写一个候选人姓名')
    return
  }
  progressLoading.value = true
  try {
    const res = await updateProgress({
      batch_no: progressRow.value.batch_no,
      status: 2,
      remark: progressRemark.value,
      hr_resume_name: valid.map(c => c.candidate_name).join(','),
      candidates: valid.map(c => ({ candidate_name: c.candidate_name, round: progressNextRound.value }))
    })
    if (res.code === 0) {
      if (res.penalty) {
        await ElMessageBox.alert(res.penalty, '业务扣罚提示', { type: 'warning', confirmButtonText: '我知道了', center: true })
      } else {
        ElMessage.success('简历发送成功')
      }
      progressShow.value = false
      fetchData()
    }
  } finally {
    progressLoading.value = false
  }
}

const submitFollow = async () => {
  if (!followAction.value) {
    ElMessage.warning('请选择跟进结果')
    return
  }
  followLoading.value = true
  try {
    const s = followCandidate.value?.status ?? 0
    const passMap: Record<number, { candidate_status: number }> = {
      0: { candidate_status: 1 },
      1: { candidate_status: 2 },
      2: { candidate_status: 3 },
    }
    const failMap: Record<number, { candidate_status: number }> = {
      0: { candidate_status: -1 },
      1: { candidate_status: -7 },
      2: { candidate_status: -3 },
    }
    let target: any
    if (followAction.value === 'pass') {
      target = passMap[s] || passMap[0]
    } else if (followAction.value === 'fail') {
      target = failMap[s]
      if (!target) {
        ElMessage.warning('当前状态不支持此操作')
        followLoading.value = false
        return
      }
    } else {
      if (s !== 2 && s !== 3) {
        ElMessage.warning('当前状态不支持此操作')
        followLoading.value = false
        return
      }
      target = { candidate_status: s === 3 ? -8 : -2 }
    }
    const payload: Record<string, any> = {
      batch_no: followRow.value.batch_no,
      candidate_status: target.candidate_status,
      candidate_id: followCandidate.value?.id,
      remark: followRemark.value,
    }
    if (target.candidate_status < 0 && target.candidate_status !== -8) {
      payload.rejected_candidate_id = followCandidate.value?.id
      payload.rejected_type = target.candidate_status === -1 ? 'resume' : target.candidate_status === -2 ? 'giveup' : 'interview'
    }
    const res = await updateProgress(payload)
    if (res.code === 0) {
      if (res.penalty) {
        await ElMessageBox.alert(res.penalty, '业务扣罚提示', { type: 'warning', confirmButtonText: '我知道了', center: true })
      } else {
        ElMessage.success('跟进成功')
      }
      followShow.value = false
      fetchData()
    } else {
      ElMessage.error(res.msg || '操作失败')
    }
  } finally {
    followLoading.value = false
  }
}

const handleCancel = async (row: any) => {
  try {
    await ElMessageBox.confirm(`确定撤销批次 ${row.batch_no} 的招聘需求吗？`, '确认撤销', { type: 'warning' })
    const res = await cancelDemand({ batch_no: row.batch_no })
    if (res.code === 0) {
      ElMessage.success('已撤销')
      fetchData()
    } else {
      ElMessage.error(res.msg || '撤销失败')
    }
  } catch {
    // cancelled
  }
}

onMounted(async () => {
  try {
    const deptRes = await getDeptList()
    const list = (deptRes.data || []).filter((d: any) => d.id)
    deptMap.value = Object.fromEntries(list.map((d: any) => [d.id, d.dept_name]))
    deptList.value = list
  } catch {}
  fetchData()
  countdownTimer = setInterval(() => {
    demands.value = [...demands.value]
  }, 60000)
  fetchTimer = setInterval(() => fetchData(true), 60000)
})
onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer)
  if (fetchTimer) clearInterval(fetchTimer)
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px; height: 100%; box-sizing: border-box; }
.search-card { background: linear-gradient(135deg, #fff8f9 0%, #ffffff 100%); padding: 16px 20px; border-radius: 8px; flex-shrink: 0; margin-bottom: 2px; }
.search-form { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin: 0 !important; }
.search-form :deep(.el-form-item) { margin: 0 !important; }
.search-input { width: 240px; }
.search-input :deep(.el-input__wrapper) { border-radius: 8px; box-shadow: 0 0 0 1px #e2e8f0 inset; }
.search-input :deep(.el-input__wrapper:hover) { box-shadow: 0 0 0 1px #cbd5e1 inset; }
.search-input :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px var(--qy-primary) inset, 0 0 0 3px var(--qy-primary-light) !important; }
.search-input :deep(.el-input__prefix .el-icon) { color: #94a3b8; font-size: 14px; }
.search-select { width: 140px; }
.search-select :deep(.el-input__wrapper) { border-radius: 8px; box-shadow: 0 0 0 1px #e2e8f0 inset; }
.search-spacer { flex: 1; }
.sync-btn {
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  border: none;
  color: #fff;
  font-weight: 600;
  border-radius: 8px;
  padding: 8px 16px;
  box-shadow: 0 2px 6px rgba(79,70,229,.25);
  transition: all .2s ease;
}
.sync-btn:hover {
  background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%);
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(79,70,229,.35);
  color: #fff;
}
.sync-btn:active { transform: translateY(0); }
.table-card { background: linear-gradient(135deg, #fff8f9 0%, #ffffff 100%); padding: 16px 20px; border-radius: 8px; flex: 1; display: flex; flex-direction: column; min-height: 0; --el-table-current-row-bg-color: transparent; }
.table-card :deep(.el-table__header-wrapper th) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%); color: #6a1b4d; font-weight: 600; }
.table-card :deep(.el-table__body tr:hover td) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important; }
.table-card :deep(.el-table__body tr.current-row > td) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important; }
.fill-table { flex: 1; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; flex-shrink: 0; }
.pagination-wrap .el-pagination { --el-pagination-button-gap: 2px; }
.text-red { color: #ef4444; font-weight: 600; animation: pulse 1.2s ease-in-out infinite; }
.text-warning { color: #f59e0b; font-weight: 600; }
.font-bold { font-weight: 700; }
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.55} }

/* 紧急程度徽章 */
.urgency-badge {
  padding: 2px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
  display: inline-block;
  line-height: 1.4;
}
.urgency-low { background: #f0fdf4; color: #22c55e; }
.urgency-medium { background: #eff6ff; color: #3b82f6; }
.urgency-high { background: #fff7ed; color: #f97316; }
.urgency-urgent { background: #fef2f2; color: #ef4444; }

/* 消耗标签 */
.consume-info-pending { display: flex; justify-content: center; }
.consume-info { display: flex; flex-direction: column; gap: 2px; align-items: center; }
.tag-init { font-size: 11px; color: #10b981; font-weight: 800; line-height: 1.4; }
.tag-supp { font-size: 11px; color: #f59e0b; font-weight: 800; line-height: 1.4; }

/* 倒计时徽章 */
.countdown-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.countdown-pill .cd-icon {
  font-size: 12px;
  line-height: 1;
}
.cd-main {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0;
}
.cd-sub {
  font-size: 11px;
  font-weight: 500;
  opacity: 0.75;
}
.cd-empty { background: #f1f5f9; color: #94a3b8; }
.cd-completed { background: #f0fdf4; color: #16a34a; }
.cd-done { background: #f0fdf4; color: #16a34a; }
.cd-closed { background: #f1f5f9; color: #64748b; }
.cd-normal { background: #eff6ff; color: #2563eb; }
.cd-warning { background: #fff7ed; color: #ea580c; }
.cd-danger {
  background: #fef2f2;
  color: #dc2626;
  animation: pulse 1.5s ease-in-out infinite;
}
.cd-expired {
  background: #dc2626;
  color: #fff;
  animation: pulse 1s ease-in-out infinite;
}
.cd-expired .cd-main { font-weight: 800; }

/* 候选人列表堆叠 */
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
.empty-text { color: #cbd5e1; }
.candidate-rejected { color: #ef4444; text-decoration: line-through; }
.candidate-passed { color: #22c55e; font-weight: 600; }
.step-passed { color: #22c55e; font-weight: 700; font-size: 14px; }

:deep(.el-table .cell) { padding: 0 4px; white-space: nowrap; }

/* 发简历弹窗 */
.progress-form { padding: 0; }
.progress-banner {
  background: #f8fafc;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 20px;
  border-left: 4px solid #3b82f6;
}
.progress-banner .pos { font-weight: 800; color: #1e293b; font-size: 14px; }
.progress-banner .batch { font-size: 12px; color: #64748b; margin-top: 2px; }
.progress-banner .round { font-size: 12px; color: #3b82f6; margin-top: 4px; font-weight: 600; }
.progress-banner .reject-stats { font-size: 12px; color: #64748b; margin-top: 6px; display: flex; gap: 8px; align-items: center; }
.progress-banner .reject-stats .divider { color: #cbd5e1; }
.progress-banner .reject-num { color: #ef4444; font-weight: 700; }
.candidates-box {
  background: #f0f9ff;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 16px;
}
.candidates-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}
.candidate-item {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}
.progress-footer {
  margin-top: 24px;
  display: flex;
  gap: 12px;
}
.progress-footer .el-button { flex: 1; height: 40px; border-radius: 8px; font-weight: 600; }

/* 岗位详情 tooltip */
:global(.job-detail-tooltip) {
  max-width: 400px;
  white-space: pre-wrap;
  line-height: 1.6;
  font-size: 12px;
}

/* 优先级行高亮 */
:deep(.priority-row) { background-color: #fef2f2 !important; }
:deep(.priority-row:hover > td) { background-color: #fee2e2 !important; }

/* 跟进操作抽屉 */
.follow-drawer { padding: 4px 0; }
.follow-drawer .info-banner {
  background: #f8fafc;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 16px;
  border-left: 4px solid #3b82f6;
}
.follow-drawer .info-banner .pos { font-weight: 800; color: #1e293b; font-size: 14px; }
.follow-drawer .info-banner .batch { font-size: 12px; color: #64748b; margin-top: 4px; }
.follow-drawer .info-banner .reject-stats { font-size: 12px; color: #64748b; margin-top: 6px; display: flex; gap: 8px; align-items: center; }
.follow-drawer .info-banner .reject-stats .divider { color: #cbd5e1; }
.follow-drawer .info-banner .reject-num { color: #ef4444; font-weight: 700; }

.candidate-box {
  background: #f0f9ff;
  padding: 10px 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}
.candidate-label { font-size: 12px; color: #64748b; }
.candidate-name { font-size: 14px; color: #2563eb; font-weight: 700; flex: 1; }
.candidate-round { font-size: 12px; color: #fff; background: #93c5fd; padding: 2px 8px; border-radius: 10px; }

.action-buttons { display: flex; gap: 12px; margin-bottom: 18px; }
.action-btn {
  flex: 1;
  height: 48px;
  border-radius: 10px;
  border: 1.5px solid #e2e8f0;
  background: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all .2s ease;
  color: #475569;
}
.action-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,.06); }
.action-btn.pass.active { border-color: #94a3b8; background: #f1f5f9; color: #1e293b; }
.action-btn.fail.active { border-color: #fca5a5; background: #fef2f2; color: #ef4444; }
.action-btn.abandon.active { border-color: #fdba74; background: #fff7ed; color: #f97316; }

.follow-drawer .form-label { font-size: 13px; color: #64748b; margin-bottom: 8px; font-weight: 500; }
.follow-drawer .footer-actions {
  margin-top: 24px;
  display: flex;
  gap: 12px;
}
.follow-drawer .footer-actions .cancel-btn { flex: 1; height: 44px; border-radius: 8px; }
.follow-drawer .footer-actions .save-btn { flex: 1.5; height: 44px; border-radius: 8px; font-weight: 600; background: linear-gradient(135deg, #93c5fd, #3b82f6); border: none; }
</style>
