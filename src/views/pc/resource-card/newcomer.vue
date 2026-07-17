<template>
  <div class="page-container">
    <!-- 筛选区域 -->
    <div class="filter-section">
      <div class="filter-row">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索候选人姓名"
          clearable
          size="default"
          @input="handleSearch"
          @clear="handleSearch"
          class="search-input"
        >
          <template #prefix>
            <el-icon class="search-icon"><Search /></el-icon>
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

    <!-- 表格 -->
    <div class="table-wrapper">
      <el-table :data="newcomers" size="small" border stripe v-loading="loading" style="width: 100%" :cell-style="{ textAlign: 'center' }" :header-cell-style="{ textAlign: 'center' }">
        <el-table-column type="index" label="序号" width="50" fixed />
        <el-table-column prop="batch_no" label="编码" width="130" fixed />
        <el-table-column prop="demand_user_name" label="招聘需求人" width="100" />
        <el-table-column prop="position_name" label="岗位" width="100">
          <template #default="{ row }">
            <el-tooltip
              :content="row.position_name"
              placement="top"
              :disabled="!row.position_name"
            >
              <span class="ellipsis-cell">{{ row.position_name }}</span>
            </el-tooltip>
          </template>
        </el-table-column>

        <el-table-column label="需求提交时间" width="130">
          <template #default="{ row }">{{ formatTime(row.submit_time) }}</template>
        </el-table-column>

        <el-table-column label="面试通过" width="100">
          <template #default="{ row }">
            <span class="candidate-name">{{ row.candidate_name }}</span>
          </template>
        </el-table-column>

        <el-table-column label="试岗开始日期" width="120">
          <template #default="{ row }">{{ formatDate(row.trial_start_date) }}</template>
        </el-table-column>
        <el-table-column prop="trial_result" label="试岗结果" width="90">
          <template #default="{ row }">
            <el-tag v-if="row.trial_result" :type="row.trial_result === '通过' ? 'success' : 'danger'" size="small" effect="plain">
              {{ row.trial_result }}
            </el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>

        <el-table-column label="试用期开始日期" width="120">
          <template #default="{ row }">{{ formatDate(row.probation_start_date) }}</template>
        </el-table-column>
        <el-table-column prop="probation_result" label="试用结果" width="90">
          <template #default="{ row }">
            <el-tag v-if="row.probation_result" :type="row.probation_result === '通过' ? 'success' : 'danger'" size="small" effect="plain">
              {{ row.probation_result }}
            </el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>

        <el-table-column label="转正日期" width="120">
          <template #default="{ row }">{{ formatDate(row.regular_date) }}</template>
        </el-table-column>

        <el-table-column prop="salary_desc" label="薪资" min-width="120">
          <template #default="{ row }">
            <span class="ellipsis-cell">{{ row.salary_desc || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="90" fixed="right">
          <template #default="{ row }">
            <el-tag :type="candidateStatusType(row.candidate_status)" size="small" effect="dark">
              {{ candidateStatusText(row.candidate_status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <div class="op-btns">
              <el-button type="primary" link @click="handleAction(row)" v-if="row.candidate_status < 6 && row.candidate_status >= 0">跟进</el-button>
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
        layout="total, prev, pager, next, sizes"
        :total="total"
        @current-change="fetchNewcomers"
        @size-change="handleSizeChange"
      />
    </div>

    <!-- 跟进操作抽屉 -->
    <el-drawer
      v-model="progressShow"
      title="新人入职跟进"
      :size="'50%'"
      destroy-on-close
      class="mobile-drawer"
    >
      <NewcomerForm :row="currentRow" @success="handleSuccess" @cancel="progressShow = false" />
    </el-drawer>

    <!-- 日志明细抽屉 -->
    <el-drawer
      v-model="logDrawerShow"
      title="跟进日志明细"
      direction="rtl"
      :size="'40%'"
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

    <!-- 转移候选人弹窗 -->
    <el-dialog
      v-model="transferDialogShow"
      title="转移候选人"
      width="450px"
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
import { Search } from '@element-plus/icons-vue'
import { getNewcomerList, getTransferTargets, transferCandidate, getDemandLogs, updateProgress } from '@/api/resource-card'
import { ElMessage, ElMessageBox } from 'element-plus'
import NewcomerForm from '../../mobile/resource-card/modules/NewcomerForm.vue'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()

const isHR = computed(() => localStorage.getItem('rc_role') === 'operator')

const loading = ref(false)
const newcomers = ref<any[]>([])

const searchKeyword = ref('')
const showAll = ref(false)
const showFailed = ref(false)
const filterType = ref<number | null>(null)

const logDrawerShow = ref(false)
const logLoading = ref(false)
const logs = ref<any[]>([])

const transferDialogShow = ref(false)
const transferLoading = ref(false)
const transferCandidateData = ref<Record<string, any>>({})
const transferTargets = ref<any[]>([])
const transferTargetBatchNo = ref('')
const transferRemark = ref('')

const progressShow = ref(false)
const currentRow = ref<any>({})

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

const showLogs = async (row: any) => {
  if (!row || !row.batch_no) {
    ElMessage.warning('批次号缺失，无法查询日志')
    return
  }
  logDrawerShow.value = true
  logLoading.value = true
  try {
    const res = await getDemandLogs(row.batch_no, row.candidate_id)
    logs.value = res.data || []
  } catch (err) {
    console.error('Fetch logs error:', err)
    logs.value = []
  } finally {
    logLoading.value = false
  }
}

const handleAction = (row: any) => {
  currentRow.value = row
  progressShow.value = true
}

const handleSuccess = () => {
  progressShow.value = false
  fetchNewcomers()
}

const handleFailQuick = async (row: any) => {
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

const formatDate = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.split('T')[0]
}
const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const candidateStatusText = (s: number) => {
  const map: Record<number, string> = { 3: '面试通过', 4: '试岗中', 5: '试用期', 6: '转正', '-1': '简历不通过', '-2': '放弃', '-3': '面试不通过', '-4': '试岗淘汰', '-5': '试用淘汰', '-6': '淘汰', '-7': '邀约失败', '-8': '放弃入岗', '-9': '放弃入职' }
  return map[s] || '跟进中'
}

const candidateStatusType = (s: number) => {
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
.page-container { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px; height: 100%; box-sizing: border-box; }

.filter-section {
  margin-bottom: 16px;
  padding: 16px 20px;
  background: linear-gradient(135deg, #fffafb 0%, #ffffff 100%);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 220px;
  max-width: 320px;
}

.search-input :deep(.el-input__wrapper) {
  border-radius: 20px;
  box-shadow: 0 0 0 1px #e2e8f0 inset !important;
  background: linear-gradient(135deg, #fce4ec 0%, #fff8f9 100%);
  transition: all 0.3s ease;
}
.search-input :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #ec407a inset !important;
}
.search-input :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 2px #ec407a inset !important;
}

.search-icon {
  font-size: 16px;
  color: #94a3b8;
}

.checkbox-text {
  font-size: 14px;
  color: #475569;
  font-weight: 500;
}

.table-wrapper {
  background: linear-gradient(135deg, #fffafb 0%, #ffffff 100%);
  padding: 16px 20px;
  border-radius: 8px;
  flex: 1;
  min-height: 0;
  --el-table-current-row-bg-color: transparent;
}

.table-wrapper :deep(.el-table) {
  font-size: 12px;
}

.table-wrapper :deep(.el-table__header-wrapper th) {
  background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important;
  color: #6a1b4d;
  font-weight: 600;
}

.table-wrapper :deep(.el-table__body tr:hover td) {
  background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important;
}

.table-wrapper :deep(.el-table__body tr.current-row > td) {
  background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important;
}

.table-wrapper :deep(.el-table th) {
  background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important;
  color: #6a1b4d;
  font-weight: 600;
}

.candidate-name {
  font-weight: 600;
  color: #1e293b;
}

.ellipsis-cell {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}

.op-btns {
  display: flex;
  gap: 4px;
  justify-content: center;
  flex-wrap: wrap;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  flex-shrink: 0;
}

.log-timeline {
  padding: 20px;
}

.log-content {
  background: #f8fafc;
  padding: 10px;
  border-radius: 8px;
}

.log-operator {
  display: inline-block;
  font-size: 13px;
  font-weight: 600;
  color: #f472b6;
  background: #fdf2f8;
  padding: 2px 10px;
  border-radius: 10px;
  margin-bottom: 6px;
}
.log-remark {
  font-size: 12px;
  color: #64748b;
  line-height: 1.4;
}

.transfer-info {
  margin-bottom: 16px;
  font-size: 14px;
  color: #475569;
  line-height: 1.6;
}

.transfer-info strong {
  color: #1e293b;
  font-weight: 700;
}
</style>
