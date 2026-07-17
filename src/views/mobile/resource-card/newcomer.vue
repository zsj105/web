<template>
  <div class="page-container">
    <!-- 筛选区域 -->
    <div class="filter-section">
      <div class="filter-row">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索候选人姓名"
          clearable
          size="small"
          @input="handleSearch"
          @clear="handleSearch"
          class="search-input"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-checkbox v-model="showAll" @change="(val: boolean) => onFilterChange(val, 'all')">
          <span class="checkbox-text">显示全部人</span>
        </el-checkbox>
        <el-checkbox v-model="showFailed" @change="(val: boolean) => onFilterChange(val, 'failed')">
          <span class="checkbox-text">显示未通过</span>
        </el-checkbox>
      </div>
    </div>

    <!-- 移动端：卡片式列表 -->
    <div v-if="isMobile" class="card-list">
      <TransitionGroup name="card-list">
        <div 
          v-for="(item, index) in newcomers" 
          :key="`${item.batch_no}-${item.candidate_id}`"
          class="newcomer-card"
          :class="{ 
            'status-success': item.candidate_status >= 6,
            'status-danger': item.candidate_status < 0 
          }"
          :style="{ animationDelay: `${index * 0.05}s` }"
        >
          <!-- 卡片头部 -->
          <div class="card-header">
            <div class="candidate-info">
              <div class="avatar">
                {{ item.candidate_name?.substring(0, 1) || '?' }}
              </div>
              <div class="info-text">
                <span class="candidate-name">{{ item.candidate_name }}</span>
                <span class="batch-no">{{ item.batch_no }}</span>
              </div>
            </div>
            <el-tag :type="candidateStatusType(item.candidate_status)" size="small" effect="dark">
              {{ candidateStatusText(item.candidate_status) }}
            </el-tag>
          </div>

          <!-- 卡片主体 -->
          <div class="card-body">
            <!-- 岗位信息 -->
            <div class="info-row primary-row">
              <div class="info-item">
                <el-icon><Briefcase /></el-icon>
                <span>{{ item.position_name }}</span>
              </div>
              <div class="info-item">
                <el-icon><User /></el-icon>
                <span>{{ item.demand_user_name }}</span>
              </div>
            </div>

            <!-- 薪资信息 -->
            <div class="salary-row" v-if="item.salary_desc">
              <el-icon><Money /></el-icon>
              <span class="salary-value">{{ item.salary_desc }}</span>
            </div>

            <!-- 时间轴 -->
            <div class="timeline-section">
              <div class="timeline-header">
                <span class="timeline-title">入职进度</span>
              </div>
              <div class="timeline-steps">
                <div class="timeline-step" :class="{ active: item.candidate_status >= 3 }">
                  <div class="step-dot"></div>
                  <div class="step-content">
                    <span class="step-label">面试通过</span>
                    <span class="step-date">{{ formatDate(item.submit_time) }}</span>
                  </div>
                </div>
                <div class="timeline-step" :class="{ active: item.candidate_status >= 4, failed: item.candidate_status === -4 }">
                  <div class="step-dot"></div>
                  <div class="step-content">
                    <span class="step-label">试岗</span>
                    <span class="step-date">{{ formatDate(item.trial_start_date) }}</span>
                  </div>
                </div>
                <div class="timeline-step" :class="{ active: item.candidate_status >= 5, failed: item.candidate_status === -5 }">
                  <div class="step-dot"></div>
                  <div class="step-content">
                    <span class="step-label">试用</span>
                    <span class="step-date">{{ formatDate(item.probation_start_date) }}</span>
                  </div>
                </div>
                <div class="timeline-step" :class="{ active: item.candidate_status >= 6, final: item.candidate_status >= 6 }">
                  <div class="step-dot"></div>
                  <div class="step-content">
                    <span class="step-label">转正</span>
                    <span class="step-date">{{ formatDate(item.regular_date) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 卡片底部 -->
          <div class="card-footer">
            <el-button size="small" type="primary" @click="handleAction(item)" v-if="item.candidate_status < 6 && item.candidate_status >= 0">跟进</el-button>
            <el-button size="small" type="warning" @click="handleGiveUpQuick(item)" v-if="item.candidate_status === 3">放弃入岗</el-button>
            <el-button size="small" type="warning" @click="handleGiveUpQuick(item)" v-if="item.candidate_status === 4">放弃入职</el-button>
            <el-button size="small" type="danger" @click="handleFailQuick(item)" v-if="item.candidate_status === 4 || item.candidate_status === 5">未通过</el-button>
            <el-button size="small" type="info" @click="showLogs(item)">日志</el-button>
            <el-button v-if="isHR" size="small" type="warning" @click="showTransferDialog(item)">转移</el-button>
          </div>
        </div>
      </TransitionGroup>

      <!-- 空状态 -->
      <el-empty 
        v-if="newcomers.length === 0 && !loading" 
        description="暂无新人跟进记录" 
        :image-size="120"
      />
    </div>

    <!-- PC端：保留表格 -->
    <div v-else class="table-wrapper glass-card">
      <el-table :data="newcomers" size="small" border stripe v-loading="loading" style="width: 100%" :cell-style="{ textAlign: 'center' }">
        <el-table-column type="index" label="序号" width="50" fixed />
        <el-table-column prop="batch_no" label="编码" width="130" fixed />
        <el-table-column prop="demand_user_name" label="招聘需求人" width="90" />
        <el-table-column prop="position_name" label="岗位" width="90" />
        
        <el-table-column label="需求提交时间" width="130">
          <template #default="{ row }">{{ formatTime(row.submit_time) }}</template>
        </el-table-column>
        
        <el-table-column label="面试通过" width="120">
          <template #default="{ row }">
            <span class="candidate-name">{{ row.candidate_name }}</span>
          </template>
        </el-table-column>

        <el-table-column label="试岗开始日期" width="110">
          <template #default="{ row }">{{ formatDate(row.trial_start_date) }}</template>
        </el-table-column>
        <el-table-column prop="trial_result" label="试岗结果" width="80" />
        
        <el-table-column label="试用期开始日期" width="110">
          <template #default="{ row }">{{ formatDate(row.probation_start_date) }}</template>
        </el-table-column>
        <el-table-column prop="probation_result" label="试用结果" width="80" />
        
        <el-table-column label="转正日期" width="110">
          <template #default="{ row }">{{ formatDate(row.regular_date) }}</template>
        </el-table-column>
        
        <el-table-column prop="salary_desc" label="薪资" width="100" />

        <el-table-column label="状态" width="100" fixed="right">
          <template #default="{ row }">
            <el-tag :type="candidateStatusType(row.candidate_status)" size="small" effect="dark">
              {{ candidateStatusText(row.candidate_status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <div class="op-btns">
              <el-button type="primary" link @click="handleAction(row)" v-if="row.candidate_status < 6 && row.candidate_status >= 0">跟进</el-button>
              <el-button type="warning" link @click="handleGiveUpQuick(row)" v-if="row.candidate_status === 3">放弃入岗</el-button>
              <el-button type="warning" link @click="handleGiveUpQuick(row)" v-if="row.candidate_status === 4">放弃入职</el-button>
              <el-button type="danger" link @click="handleFailQuick(row)" v-if="row.candidate_status === 4 || row.candidate_status === 5">未通过</el-button>
              <el-button v-if="isHR" type="info" link @click="showLogs(row)">日志</el-button>
              <el-button type="warning" link @click="showTransferDialog(row)">转移</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页 -->
    <div class="pagination-wrapper" v-if="total > pageSize">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        size="small"
        background
        layout="total, prev, pager, next"
        :total="total"
        @current-change="fetchNewcomers"
        @size-change="handleSizeChange"
      />
    </div>

    <!-- 跟进操作抽屉 -->
    <el-drawer 
      v-model="progressShow" 
      title="新人入职跟进" 
      :size="isMobile ? '95%' : '50%'" 
      destroy-on-close 
      class="mobile-drawer"
    >
      <NewcomerForm :row="currentRow" @success="handleSuccess" @cancel="progressShow = false" />
    </el-drawer>

    <!-- 日志明细抽屉 -->
    <el-drawer 
      v-model="logDrawerShow" 
      title="跟进日志明细" 
      direction="btt"
      :size="isMobile ? '80%' : '50%'" 
      class="mobile-drawer"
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
      </div>
    </el-drawer>

    <!-- 转移候选人弹窗 -->
    <el-dialog 
      v-model="transferDialogShow" 
      title="转移候选人" 
      :width="isMobile ? '95%' : '400px'" 
      class="transfer-dialog"
    >
      <div v-loading="transferLoading">
        <p class="transfer-info">将 <strong>{{ transferCandidateData.candidate_name }}</strong> 从当前批次转移到：</p>
        <el-select v-model="transferTargetBatchNo" placeholder="请选择目标批次" style="width: 100%">
          <el-option
            v-for="item in transferTargets"
            :key="item.batch_no"
            :label="item.label"
            :value="item.batch_no"
          />
        </el-select>
        <el-input
          v-model="transferRemark"
          type="textarea"
          :rows="2"
          placeholder="备注（可选）"
          style="margin-top: 12px"
        />
      </div>
      <template #footer>
        <el-button @click="transferDialogShow = false">取消</el-button>
        <el-button type="primary" @click="confirmTransfer" :loading="transferLoading" :disabled="!transferTargetBatchNo">确认转移</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { Briefcase, Money, Search, User } from '@element-plus/icons-vue'
import { getDemandLogs, updateProgress, getTransferTargets, transferCandidate, getNewcomerList } from '@/api/resource-card'
import { ElMessage, ElMessageBox } from 'element-plus'
import NewcomerForm from './modules/NewcomerForm.vue'
import { useResponsive } from '@/composables/useResponsive'
import { useUserStore } from '@/store/user'

const { isMobile } = useResponsive()
const userStore = useUserStore()

const isHR = computed(() => localStorage.getItem('rc_role') === 'operator')

const loading = ref(false)
const newcomers = ref([])

const searchKeyword = ref('')
const showAll = ref(false)
const showFailed = ref(false)
const filterType = ref<number | null>(null)

const logDrawerShow = ref(false)
const logLoading = ref(false)
const logs = ref([])

const transferDialogShow = ref(false)
const transferLoading = ref(false)
const transferCandidateData = ref<Record<string, any>>({})
const transferTargets = ref([])
const transferTargetBatchNo = ref('')
const transferRemark = ref('')

const progressShow = ref(false)
const currentRow = ref({})

const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const fetchNewcomers = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { page: currentPage.value, limit: pageSize.value }
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value
    }
    if (filterType.value !== null) {
      params.filter_type = filterType.value
    }
    const res = await getNewcomerList(params)
    newcomers.value = res.data || []
    total.value = res.total || 0
  } finally {
    loading.value = false
  }
}

const onFilterChange = (val: boolean, which: string) => {
  if (which === 'all') {
    showAll.value = val
    if (val) showFailed.value = false
  } else {
    showFailed.value = val
    if (val) showAll.value = false
  }
  filterType.value = showAll.value ? 1 : showFailed.value ? 2 : null
  currentPage.value = 1
  fetchNewcomers()
}

const handleSearch = () => {
  currentPage.value = 1
  fetchNewcomers()
}

const showLogs = async (item) => {
  if (!item || !item.batch_no) {
    ElMessage.warning('批次号缺失，无法查询日志')
    return
  }
  logDrawerShow.value = true
  logLoading.value = true
  try {
    const res = await getDemandLogs(item.batch_no, item.candidate_id)
    logs.value = res.data || []
  } catch (err) {
    console.error('Fetch logs error:', err)
    logs.value = []
  } finally {
    logLoading.value = false
  }
}

const handleAction = (row) => {
  currentRow.value = row
  progressShow.value = true
}

const handleSuccess = () => {
  progressShow.value = false
  // 关闭跟进抽屉后，确保搜索关键词被清空
  searchKeyword.value = ''
  fetchNewcomers()
}

const handleFailQuick = async (row) => {
  const targetStatus = row.candidate_status === 4 ? -4 : -5
  const statusText = row.candidate_status === 4 ? '试岗' : '试用期'
  try {
    await ElMessageBox.confirm(
      `确认将【${row.candidate_name}】标记为${statusText}未通过？`,
      '操作确认',
      { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  try {
    const res = await updateProgress({
      batch_no: row.batch_no,
      candidate_status: targetStatus,
      candidate_id: row.candidate_id,
      remark: '快捷操作：标记未通过',
      trial_result: row.candidate_status === 4 ? '不通过' : undefined,
      probation_result: row.candidate_status === 5 ? '不通过' : undefined
    })
    if (res.code === 0) {
      ElMessage.success('已标记为未通过')
      if (res.penalty) {
        ElMessage.warning(res.penalty)
      }
      fetchNewcomers()
    } else {
      ElMessage.error(res.msg || '操作失败')
    }
  } catch (err) {
    ElMessage.error(err?.message || '网络错误')
  }
}

const handleGiveUpQuick = async (row) => {
  const info = row.candidate_status === 3
    ? { target: -8, text: '放弃入岗', label: '入岗' }
    : { target: -9, text: '放弃入职', label: '入职' }
  try {
    await ElMessageBox.confirm(
      `确认【${row.candidate_name}】${info.text}？`,
      '操作确认',
      { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  try {
    const res = await updateProgress({
      batch_no: row.batch_no,
      candidate_status: info.target,
      candidate_id: row.candidate_id,
      remark: `快捷操作：${info.text}`
    })
    if (res.code === 0) {
      ElMessage.success(`已标记为${info.text}`)
      fetchNewcomers()
    } else {
      ElMessage.error(res.msg || '操作失败')
    }
  } catch (err) {
    ElMessage.error(err?.message || '网络错误')
  }
}

const handleSizeChange = () => {
  currentPage.value = 1
  fetchNewcomers()
}

const showTransferDialog = async (row: any) => {
  transferCandidateData.value = row
  transferTargetBatchNo.value = ''
  transferRemark.value = ''
  transferLoading.value = true
  try {
    const res = await getTransferTargets(row.batch_no)
    
    if (res.code !== 0) {
      transferLoading.value = false
      return
    }

    transferTargets.value = res.data || []
    if (transferTargets.value.length === 0) {
      ElMessage.warning('没有可转移的目标批次')
      transferLoading.value = false
      return
    }
    
    transferDialogShow.value = true
  } catch (err) {
    console.error('Fetch transfer targets error:', err)
    transferTargets.value = []
  } finally {
    transferLoading.value = false
  }
}

const confirmTransfer = async () => {
  if (!transferTargetBatchNo.value) {
    ElMessage.warning('请选择目标批次')
    return
  }
  transferLoading.value = true
  try {
    const res = await transferCandidate({
      candidate_id: transferCandidateData.value.candidate_id,
      target_batch_no: transferTargetBatchNo.value,
      remark: transferRemark.value
    })
    if (res.code === 0) {
      ElMessage.success('转移成功')
      transferDialogShow.value = false
      fetchNewcomers()
    } else {
      ElMessage.error(res.msg || '转移失败')
    }
  } catch (err) {
    console.error('Transfer error:', err)
  } finally {
    transferLoading.value = false
  }
}

const formatDate = (d) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.split('T')[0]
}
const formatTime = (d) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const candidateStatusText = (s) => {
  const map = { 3: '面试通过', 4: '试岗中', 5: '试用期', 6: '转正', '-1': '简历不通过', '-2': '放弃', '-3': '面试不通过', '-4': '试岗淘汰', '-5': '试用淘汰', '-6': '淘汰', '-7': '邀约失败', '-8': '放弃入岗', '-9': '放弃入职' }
  return map[s] || '跟进中'
}

const candidateStatusType = (s) => {
  if (s >= 6) return 'success'
  if (s < 0) return 'danger'
  if (s >= 4) return 'warning'
  return 'info'
}

onMounted(async () => {
  userStore.fetchRcRole()
  fetchNewcomers()
})
</script>

<style scoped>
/* 页面容器 */
.page-container { 
  padding: 16px; 
  background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%);
  min-height: 100vh;
}

/* 筛选区域 */
.filter-section {
  margin-bottom: 16px;
  padding: 12px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 180px;
}

.checkbox-text {
  font-size: 14px;
  color: #475569;
}

/* 卡片列表 */
.card-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
}

/* 新人卡片 */
.newcomer-card {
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

.newcomer-card:hover {
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.15);
  transform: translateY(-2px);
}

.newcomer-card.status-success {
  border-left: 4px solid #22c55e;
  background: linear-gradient(135deg, #fff 0%, #f0fdf4 100%);
}

.newcomer-card.status-danger {
  border-left: 4px solid #ef4444;
  background: linear-gradient(135deg, #fff 0%, #fef2f2 100%);
}

/* 卡片头部 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 14px;
  padding-bottom: 14px;
  border-bottom: 1px dashed #e2e8f0;
}

.candidate-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 18px;
}

.info-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.candidate-name {
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
}

.batch-no {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 600;
}

/* 卡片主体 */
.card-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.primary-row {
  justify-content: space-between;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #475569;
}

.info-item .el-icon {
  color: #94a3b8;
  font-size: 14px;
}

/* 薪资行 */
.salary-row {
  display: flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  padding: 8px 12px;
  border-radius: 10px;
}

.salary-row .el-icon {
  color: #d97706;
  font-size: 16px;
}

.salary-value {
  font-size: 14px;
  font-weight: 700;
  color: #92400e;
}

/* 时间轴 */
.timeline-section {
  background: #f8fafc;
  border-radius: 12px;
  padding: 14px;
}

.timeline-header {
  margin-bottom: 12px;
}

.timeline-title {
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.timeline-steps {
  display: flex;
  justify-content: space-between;
  position: relative;
}

.timeline-steps::before {
  content: '';
  position: absolute;
  top: 6px;
  left: 10%;
  right: 10%;
  height: 2px;
  background: #e2e8f0;
}

.timeline-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  position: relative;
  z-index: 1;
  flex: 1;
}

.step-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #e2e8f0;
  border: 2px solid white;
  box-shadow: 0 0 0 2px #e2e8f0;
  transition: all 0.3s ease;
}

.timeline-step.active .step-dot {
  background: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
}

.timeline-step.final .step-dot {
  background: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.2);
}

.timeline-step.failed .step-dot {
  background: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.2);
}

.timeline-step.failed .step-label {
  color: #ef4444;
}

.step-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.step-label {
  font-size: 10px;
  font-weight: 600;
  color: #94a3b8;
}

.timeline-step.active .step-label {
  color: #475569;
}

.step-date {
  font-size: 9px;
  color: #cbd5e1;
  font-weight: 500;
}

.timeline-step.active .step-date {
  color: #64748b;
}

/* 卡片底部 */
.card-footer {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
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
  overflow: hidden;
  border-radius: 16px;
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

/* 表格内样式 */
:deep(.el-table) { font-size: 12px; }
:deep(.el-table th) { background-color: #f1f5f9 !important; color: #475569; font-weight: 800; }

.op-btns { display: flex; gap: 8px; justify-content: center; }

/* 日志抽屉 */
.log-timeline { padding: 20px; }
.log-content { background: #f8fafc; padding: 10px; border-radius: 8px; }
.log-operator { display: inline-block; font-size: 13px; font-weight: 600; color: #f472b6; background: #fdf2f8; padding: 2px 10px; border-radius: 10px; margin-bottom: 6px; }
.log-remark { font-size: 12px; color: #64748b; line-height: 1.4; }

/* 转移弹窗 */
.transfer-info {
  margin-bottom: 16px;
  font-size: 14px;
  color: #475569;
  line-height: 1.6;
}

.transfer-info strong {
  color: #1e293b;
}

/* 响应式 */
@media (max-width: 768px) {
  .page-container { padding: 12px; }
  
  .newcomer-card {
    padding: 14px;
    border-radius: 14px;
  }
  
  .avatar {
    width: 38px;
    height: 38px;
    font-size: 16px;
  }
  
  .candidate-name {
    font-size: 15px;
  }
  
  .timeline-steps::before {
    left: 15%;
    right: 15%;
  }
}
</style>
