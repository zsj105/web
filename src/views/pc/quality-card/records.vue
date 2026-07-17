<template>
  <div class="page-container">
    <div class="search-card">
      <el-form :inline="true" size="small">
        <el-form-item label="状态">
          <el-select v-model="filterStatus" placeholder="全部" clearable style="width:120px" @change="fetchData">
            <el-option label="审批中" :value="0" />
            <el-option label="跟进中" :value="1" />
            <el-option label="已完结" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="申请时间">
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" value-format="YYYY-MM-DD" @change="fetchData" />
        </el-form-item>
        <el-form-item>
          <el-button v-if="userRoles.includes('管理员')" @click="handleSync" :loading="syncLoading">同步</el-button>
          <el-button v-if="userRoles.includes('管理员')" @click="handleExport" :loading="exportLoading">导出</el-button>
        </el-form-item>
        <el-form-item style="float:right">
          <el-button type="success" @click="openApply(true)">发起审批</el-button>
          <el-button v-if="userRoles.includes('管理员')" @click="openApply(false)">直接申请</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-card">
      <el-table :data="applyList" stripe v-loading="loading" size="small" empty-text="暂无申请" style="width:100%">
        <el-table-column label="状态" width="80" fixed="left">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="投诉等级" width="120">
          <template #default="{ row }">
            <el-tag :color="levelColor(row.apply_level)" size="small" effect="dark" style="color:#fff">{{ levelLabel(row.apply_level) }}</el-tag>
            <template v-if="row.confirm_level && row.confirm_level !== row.apply_level">
              <span style="margin:0 4px;color:#94a3b8">→</span>
              <el-tag :color="levelColor(row.confirm_level)" size="small" effect="dark" style="color:#fff">{{ levelLabel(row.confirm_level) }}</el-tag>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="100" prop="source" show-overflow-tooltip />
        <el-table-column label="申请时间" width="140">
          <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
        </el-table-column>
        <!-- <el-table-column label="申请人" width="90" prop="create_name" /> -->
        <el-table-column label="客户姓名" width="100" show-overflow-tooltip>
          <template #default="{ row }">{{ row.customer_name || '-' }}</template>
        </el-table-column>
        <el-table-column label="联系方式" width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.customer_phone || '-' }}</template>
        </el-table-column>
        <el-table-column label="订单编号" width="120" prop="complaint_order_no" />
        <el-table-column label="出游周期" width="160">
          <template #default="{ row }">
            {{ formatDate(row.departure_time) }} ~ {{ formatDate(row.return_time) }}
          </template>
        </el-table-column>
        <el-table-column label="线路名称" width="140" prop="route_name" show-overflow-tooltip />
        <el-table-column label="客诉事由详情" min-width="180" prop="complaint_details" show-overflow-tooltip />
        <!-- <el-table-column label="处理结果" min-width="150" prop="remark" show-overflow-tooltip /> -->
        <el-table-column label="跟进详情" min-width="150" prop="situation_description" show-overflow-tooltip />
        <el-table-column label="应收费用" width="100">
          <template #default="{ row }">{{ row.total_fee ? '¥' + row.total_fee.toFixed(2) : '-' }}</template>
        </el-table-column>
        <el-table-column label="费用归属" width="140">
          <template #default="{ row }">
            <span v-if="row.fee_users?.length">{{ row.fee_users.map((u:any) => u.user_name).join('、') }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button v-if="userRoles.includes('管理员')" type="primary" link size="small" @click="openEditFee(row)">编辑</el-button>
            <el-button v-if="userRoles.includes('管理员')" type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize" background layout="total, prev, pager, next" :total="total" @current-change="fetchData" />
      </div>
    </div>

    <!-- 发起申请弹窗 -->
    <el-dialog v-model="showApply" title="发起品控卡申请" width="720px" destroy-on-close @close="resetApply">
      <div class="steps">
        <div :class="['step', { active: applyStep >= 1, done: applyStep > 1 }]"><span class="step-num">1</span> 选择客诉</div>
        <div :class="['step', { active: applyStep >= 2, done: applyStep > 2 }]"><span class="step-num">2</span> 分摊人员</div>
        <div :class="['step', { active: applyStep >= 3, done: applyStep > 3 }]"><span class="step-num">3</span> 品控等级</div>
      </div>

      <!-- Step 1 -->
      <div v-show="applyStep === 1" class="step-content">
        <el-form label-width="120px" size="default">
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
          </div>
        </div>
        <div v-if="searched && searchResults.length === 0 && creatingFromOrder" class="new-complaint-section">
          <div class="section-title">正在查询订单信息...</div>
          <el-skeleton :rows="3" animated />
        </div>
        <div v-if="!searched" class="step-hint">请输入订单号搜索已有客诉</div>
        <div class="step-actions" v-if="selectedComplaint || complaintConfirmed">
          <el-button type="primary" :loading="checkingDuplicate" @click="goToStep2">下一步：分摊人员</el-button>
        </div>
      </div>

      <!-- Step 2 -->
      <div v-show="applyStep === 2" class="step-content">
        <el-form label-width="120px" size="default">
          <el-form-item label="客户姓名">
            <el-input v-model="complaintForm.customer_name" placeholder="请输入客户姓名" style="width:300px" />
          </el-form-item>
          <el-form-item label="联系方式">
            <el-input v-model="complaintForm.customer_phone" placeholder="请输入联系方式" style="width:300px" />
          </el-form-item>
          <el-form-item label="客诉事由">
            <el-input v-model="complaintForm.complaint_details" type="textarea" :rows="3" placeholder="详细描述客诉事由..." style="width:500px" />
          </el-form-item>
          <el-form-item label="费用归属人">
            <el-select v-model="selectedUsers" multiple filterable placeholder="选择费用归属人（可多选）" style="width:400px" @change="updateUserList">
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
          <el-button @click="applyStep = 1">上一步</el-button>
          <el-button type="primary" @click="applyStep = 3" :disabled="selectedUsers.length === 0">下一步：选择等级</el-button>
        </div>
      </div>

      <!-- Step 3 -->
      <div v-show="applyStep === 3" class="step-content">
        <el-form label-width="120px" size="default">
          <el-form-item label="费用归属">
            <div class="info-box">{{ selectedUserNames.join('、') }}</div>
          </el-form-item>
          <el-form-item label="投诉等级">
            <div class="level-selector">
              <div v-for="lv in applyLevelOptions" :key="lv.value" :class="['level-option', { active: applyForm.applyLevel === lv.value }]" @click="applyForm.applyLevel = lv.value">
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
        <div class="step-actions">
          <el-button @click="applyStep = 2">上一步</el-button>
          <el-button type="primary" size="large" :loading="submitting" @click="submitApply">提交申请</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 处理申请弹窗 -->
    <el-dialog v-model="showConfirm" title="处理申请" width="520px" destroy-on-close>
      <el-form :model="confirmForm" ref="confirmFormRef" label-position="top" size="small">
        <el-form-item label="事件描述">
          <div class="event-box">{{ currentApply?.event_desc || '-' }}</div>
        </el-form-item>
        <el-form-item label="确认等级" prop="confirm_level">
          <div class="level-selector">
            <div v-for="lv in confirmLevelOptions" :key="lv.value" :class="['level-option', { active: confirmForm.confirm_level === lv.value }]" @click="confirmForm.confirm_level = lv.value">
              <div class="level-indicator" :style="{ background: lv.color }">{{ lv.label }}</div>
              <div class="level-content">
                <div class="level-title">{{ lv.label }}</div>
                <div class="level-desc">{{ lv.desc }}</div>
                <div class="level-price">{{ lv.price }}</div>
              </div>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="处理时长" v-if="confirmForm.confirm_level === 3">
          <div style="font-size:12px;color:#94a3b8;margin-bottom:6px">根据申请时间（{{ formatDate(currentApply?.create_time) }}）自动计算</div>
          <el-select v-model="confirmForm.processing_tier" placeholder="选择处理时长（自动计算）" style="width:100%">
            <el-option :value="1" label="2天至1周（含） - ¥2,000" />
            <el-option :value="2" label="1周至1个月（含） - ¥2,500" />
            <el-option :value="3" label="1个月以上 - ¥3,000" />
          </el-select>
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input v-model="confirmForm.adjust_reason" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showConfirm = false">取消</el-button>
        <el-button type="primary" :loading="confirmLoading" @click="handleConfirm" :disabled="confirmForm.confirm_level === 3 && !confirmForm.processing_tier">确认</el-button>
      </template>
    </el-dialog>

    <!-- 日志弹窗 -->
    <el-dialog v-model="showLog" title="操作日志" width="560px" destroy-on-close>
      <div v-loading="logLoading" class="log-list">
        <div v-for="(log, i) in logList" :key="i" class="log-item">
          <div class="log-dot" :style="{ background: logActionColor(log.action_type) }"></div>
          <div class="log-body">
            <div><el-tag size="small" :type="logActionTag(log.action_type)">{{ logActionLabel(log.action_type) }}</el-tag></div>
            <div style="font-size:12px;color:#94a3b8;margin:2px 0">{{ formatTime(log.create_time) }}</div>
            <div v-if="log.remark" style="font-size:13px;color:#475569">{{ log.remark }}</div>
          </div>
        </div>
        <el-empty v-if="!logLoading && logList.length === 0" description="暂无日志" />
      </div>
    </el-dialog>

    <!-- 编辑费用弹窗 -->
    <el-dialog v-model="showEditFee" title="编辑费用" width="480px" destroy-on-close @close="resetEditFee">
      <el-form label-width="120px" size="default">
        <el-form-item label="应收费用">
          <el-input-number v-model="editFeeForm.total_fee" :min="0" :precision="2" :controls="false" style="width:200px" />
        </el-form-item>
        <el-form-item label="费用归属人">
          <el-select v-model="editFeeUsers" multiple filterable placeholder="选择费用归属人（可多选）" style="width:300px">
            <el-option v-for="u in availableUsers" :key="u.userid" :label="u.name" :value="u.userid">
              <span>{{ u.name }}</span>
              <span class="user-type-tag" v-if="u.user_type === 1">C级</span>
              <span class="user-type-tag" v-else-if="u.user_type === 2">私顾</span>
            </el-option>
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditFee = false">取消</el-button>
        <el-button type="primary" :loading="editFeeLoading" @click="handleEditFee" :disabled="editFeeUsers.length === 0">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getApplyList, getApplyDetail, pollApprovals as pollQualityApprovals, confirm as confirmApply, completeApply, apply as applyQualityCard, complaintSearch, createComplaint, getSGUsers, getCLevelUsers, createComplaintFromOrder, queryOrder, checkDuplicateOrder, exportQualityCard, getAllUsers, updateFee, deleteApply } from '@/api/quality-card'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/store/user'
import dayjs from 'dayjs'

const userStore = useUserStore()
const userRoles = computed(() => userStore.qcRoles)

const loading = ref(false)
const syncLoading = ref(false)
const exportLoading = ref(false)
const applyList = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const filterStatus = ref<number | null>(null)
const filterUserType = ref<number | null>(null)
const dateRange = ref<string[]>([dayjs().startOf('month').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')])
const showConfirm = ref(false)
const confirmLoading = ref(false)
const confirmFormRef = ref<any>(null)
const currentApply = ref<any>(null)
const confirmForm = ref({ confirm_level: 2, adjust_reason: '', processing_tier: null as number | null })
const showLog = ref(false)
const logLoading = ref(false)
const logList = ref<any[]>([])
const needApproval = ref(false)

const confirmLevelOptions = [
  { value: 2, label: '黄色', desc: '品控部门提供协助处理', price: '¥500/单', color: '#f59e0b' },
  { value: 3, label: '橙色', desc: '品控部门全权主导处理（按时长计费）', price: '¥2,000~3,000/单', color: '#f97316' },
  { value: 4, label: '红色', desc: '品控部门处理升级事件', price: '¥5,000/单', color: '#ef4444' },
]

const statusLabel = (s: number) => ({ 0: '审批中', 1: '跟进中', 2: '已完结' })[s] || '未知'
const statusTag = (s: number) => ({ 0: 'info', 1: 'warning', 2: 'success' })[s] || 'info'
const levelLabel = (v: number) => ({ 2: '黄', 3: '橙', 4: '红' })[v] || '-'
const levelColor = (v: number) => ({ 2: '#f59e0b', 3: '#f97316', 4: '#ef4444' })[v] || '#94a3b8'
const logActionLabel = (t: number) => ({ 1: '提交', 2: '审批通过', 3: '驳回', 4: '确认', 5: '取消', 6: '提醒' })[t] || '其他'
const logActionTag = (t: number) => ({ 1: 'primary', 2: 'success', 3: 'danger', 4: 'warning', 5: 'info', 6: 'warning' })[t] || 'info'
const logActionColor = (t: number) => ({ 1: '#3b82f6', 2: '#22c55e', 3: '#ef4444', 4: '#f59e0b', 5: '#94a3b8', 6: '#f59e0b' })[t] || '#94a3b8'

const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}
const formatDate = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.substring(0, 10)
}

const fetchData = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { page: page.value, size: pageSize.value }
    if (filterStatus.value !== null) params.status = filterStatus.value
    if (filterUserType.value !== null) params.userType = filterUserType.value
    if (dateRange.value?.length === 2) {
      params.startTime = dateRange.value[0]
      params.endTime = dateRange.value[1]
    }
    const res = await getApplyList(params)
    applyList.value = res.data || []
    total.value = res.total || 0
  } finally { loading.value = false }
}

const handleSync = async () => {
  syncLoading.value = true
  try {
    const res = await pollQualityApprovals()
    if (res.code === 0) { ElMessage.success('同步成功'); fetchData() }
    else ElMessage.error(res.msg || '同步失败')
  } catch { ElMessage.error('同步失败')
  } finally { syncLoading.value = false }
}

const handleExport = async () => {
  exportLoading.value = true
  try {
    const params: Record<string, any> = {}
    if (filterStatus.value !== null) params.status = filterStatus.value
    if (filterUserType.value !== null) params.userType = filterUserType.value
    if (dateRange.value?.length === 2) {
      params.startTime = dateRange.value[0]
      params.endTime = dateRange.value[1]
    }
    const blob = await exportQualityCard(params)
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '品控卡申请记录.xlsx'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch {
    ElMessage.error('导出失败')
  } finally { exportLoading.value = false }
}

const calcTier = (createTime: string) => {
  if (!createTime || createTime.startsWith('0001')) return null
  const create = new Date(createTime)
  const now = new Date()
  const days = Math.floor((now.getTime() - create.getTime()) / (1000 * 60 * 60 * 24))
  if (days <= 7) return 1
  if (days <= 30) return 2
  return 3
}

const openConfirm = (row: any) => {
  currentApply.value = row
  const suggestedTier = row.processing_tier || calcTier(row.create_time)
  confirmForm.value = {
    confirm_level: row.confirm_level || row.apply_level,
    adjust_reason: row.adjust_reason || '',
    processing_tier: suggestedTier
  }
  showConfirm.value = true
}

const handleConfirm = async () => {
  confirmLoading.value = true
  try {
    const res = await confirmApply({
      id: currentApply.value.id,
      confirm_level: confirmForm.value.confirm_level,
      adjust_reason: confirmForm.value.adjust_reason,
      processing_tier: confirmForm.value.confirm_level === 3 ? confirmForm.value.processing_tier : null
    })
    if (res.code === 0) { ElMessage.success('确认成功'); showConfirm.value = false; fetchData() }
  } finally { confirmLoading.value = false }
}

const handleComplete = async (row: any) => {
  try {
    const res = await completeApply({ id: row.id })
    if (res.code === 0) { ElMessage.success('已完结'); fetchData() }
    else ElMessage.error(res.msg || '操作失败')
  } catch { ElMessage.error('操作失败') }
}

const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除该品控卡申请吗？\n订单号：${row.complaint_order_no || row.order_no || '-'}\n客户：${row.customer_name || '-'}`,
      '删除确认',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  try {
    const res = await deleteApply({ id: row.id })
    if (res.code === 0) { ElMessage.success('删除成功'); fetchData() }
    else ElMessage.error(res.msg || '删除失败')
  } catch { ElMessage.error('删除失败') }
}

const openLogs = async (row: any) => {
  showLog.value = true
  logLoading.value = true
  logList.value = []
  try {
    const res = await getApplyDetail(row.id)
    if (res.data) logList.value = res.data.logs || []
  } finally { logLoading.value = false }
}

// --- 发起申请相关 ---
const showApply = ref(false)
const applyStep = ref(1)
const submitting = ref(false)
const cOrgId = ref<any>(null)
const bOrgId = ref<any>(null)
const cOrgList = ref<any[]>([])
const selectedCOrgId = ref<any>(null)
const selfUserId = ref(localStorage.getItem('rc_uid') || '')
const selfUserName = ref(localStorage.getItem('rc_uname') || '')
const searchKeyword = ref('')
const searched = ref(false)
const searchResults = ref<any[]>([])
const selectedComplaint = ref<any>(null)
const complaintConfirmed = ref(false)
const creatingFromOrder = ref(false)
const checkingDuplicate = ref(false)
const selectedUsers = ref<string[]>([])

// --- 编辑费用相关 ---
const showEditFee = ref(false)
const editFeeLoading = ref(false)
const editFeeForm = ref({ id: 0, total_fee: 0 })
const editFeeUsers = ref<string[]>([])
const editFeeApplyId = ref(0)

const openEditFee = async (row: any) => {
  editFeeApplyId.value = row.id
  editFeeForm.value = { id: row.id, total_fee: row.total_fee || 0 }
  editFeeUsers.value = row.fee_users?.map((u: any) => u.user_id) || []
  if (availableUsers.value.length === 0) await fetchRoleAndUsers()
  showEditFee.value = true
}

const resetEditFee = () => {
  editFeeApplyId.value = 0
  editFeeForm.value = { id: 0, total_fee: 0 }
  editFeeUsers.value = []
}

const handleEditFee = async () => {
  editFeeLoading.value = true
  try {
    const userList = editFeeUsers.value.map(id => {
      const u = availableUsers.value.find(x => x.userid === id)
      return { user_id: id, user_name: u ? u.name : id }
    })
    const res = await updateFee({
      id: editFeeApplyId.value,
      total_fee: editFeeForm.value.total_fee,
      user_ids: userList
    })
    if (res.code === 0) {
      ElMessage.success('修改成功')
      showEditFee.value = false
      fetchData()
    } else ElMessage.error(res.msg || '修改失败')
  } catch { ElMessage.error('修改失败')
  } finally { editFeeLoading.value = false }
}
const availableUsers = ref<any[]>([])
const selectedUserNames = ref<string[]>([])

const applyForm = ref({ userType: 2, userId: selfUserId.value, userName: selfUserName.value, applyLevel: 2, eventDesc: '' })

const complaintForm = ref({ order_no: '', customer_info: '', complaint_details: '', customer_name: '', customer_phone: '' })
const reqPersonnelId = ref(0)
const reqPersonnelName = ref('')

const applyLevelOptions = [
  { value: 2, label: '黄色', desc: '品控部门提供协助处理（话术指导、应对策略、赔偿尺度等）', price: '¥500/单', color: '#f59e0b' },
  { value: 3, label: '橙色', desc: '品控部门全权主导处理（按处理时长分档计费）', price: '¥2,000~3,000/单', color: '#f97316' },
  { value: 4, label: '红色', desc: '品控部门处理升级事件（督办件、举报件、诉讼件、群体性事件）', price: '¥5,000/单', color: '#ef4444' },
]

const displayCustomerInfo = computed(() => {
  if (selectedComplaint.value) return selectedComplaint.value.customer_info || '-'
  return complaintForm.value.customer_info || '-'
})
const displayCustomerName = computed(() => {
  if (selectedComplaint.value?.customer_name) return selectedComplaint.value.customer_name
  if (selectedComplaint.value?.customer_info) return selectedComplaint.value.customer_info.split(' ')[0]
  return '-'
})
const displayCustomerPhone = computed(() => {
  if (selectedComplaint.value?.customer_phone) return selectedComplaint.value.customer_phone
  if (selectedComplaint.value?.customer_info) {
    const parts = selectedComplaint.value.customer_info.split(' ')
    return parts.length > 1 ? parts[parts.length - 1] : '-'
  }
  return '-'
})

const openApply = async (withApproval: boolean) => {
  showApply.value = true
  applyStep.value = 1
  needApproval.value = withApproval
  await fetchRoleAndUsers()
}

const resetApply = () => {
  applyStep.value = 1
  searchKeyword.value = ''
  searched.value = false
  searchResults.value = []
  selectedComplaint.value = null
  complaintConfirmed.value = false
  creatingFromOrder.value = false
  selectedUsers.value = []
  selectedUserNames.value = []
  applyForm.value.eventDesc = ''
  applyForm.value.applyLevel = 2
  complaintForm.value = { order_no: '', customer_info: '', complaint_details: '', customer_name: '', customer_phone: '' }
  reqPersonnelId.value = 0
  reqPersonnelName.value = ''
  needApproval.value = false
}

const fetchRoleAndUsers = async () => {
  try {
    const [sgRes, clRes, allRes] = await Promise.all([
      getSGUsers(),
      getCLevelUsers({}),
      getAllUsers()
    ])
    if (userStore.qcOrgs.length > 0) {
      cOrgList.value = userStore.qcOrgs
      selectedCOrgId.value = userStore.qcOrgs[0].id
      cOrgId.value = userStore.qcOrgs[0].id
      bOrgId.value = userStore.qcOrgs[0].b_org_id || null
    }
    if (userRoles.value.includes('C级')) applyForm.value.userType = 1
    else if (userRoles.value.includes('私顾')) applyForm.value.userType = 2
    const users: any[] = []
    if (sgRes.code === 0 && sgRes.data) users.push(...sgRes.data)
    if (clRes.code === 0 && clRes.data) {
      clRes.data.forEach((u: any) => {
        if (!users.find(x => x.userid === u.userid)) users.push(u)
      })
    }
    if (allRes.code === 0 && allRes.data) {
      allRes.data.forEach((u: any) => {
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
  searchResults.value = []
  creatingFromOrder.value = false
  try {
    const res = await complaintSearch({ search: searchKeyword.value, page: 1, size: 5 })
    const list = (res.code === 0 ? res.data : []) || []
    if (list.length > 0) {
      searchResults.value = list
    } else {
      creatingFromOrder.value = true
      try {
        const orderRes = await queryOrder({ search: searchKeyword.value, page: 1, size: 1 })
        if (orderRes.code === 0 && orderRes.data?.length > 0) {
          const order = orderRes.data[0]
          const customerInfo = (order.customer_full_name + ' ' + (order.customer_phone || '')).trim()
          complaintConfirmed.value = true
          complaintForm.value.order_no = order.order_no || ''
          complaintForm.value.customer_info = customerInfo
          complaintForm.value.complaint_details = ''
          complaintForm.value.customer_name = order.customer_full_name || order.customer_name || ''
          complaintForm.value.customer_phone = order.customer_phone || ''
          reqPersonnelId.value = order.personnel_id || 0
          reqPersonnelName.value = order.personnel_name || ''
          ElMessage.success('已找到该订单，请完善信息')
        } else {
          ElMessage.error('未找到该订单')
        }
      } catch {
        ElMessage.error('查询订单失败')
      } finally { creatingFromOrder.value = false }
    }
  } catch { searchResults.value = [] }
}

const parseCustomerInfo = (info: string) => {
  if (!info) return { name: '-', phone: '-' }
  const parts = info.split(/\s+/)
  if (parts.length > 1) return { name: parts[0], phone: parts.slice(1).join('') }
  const m = info.match(/^(.+?)(\d{7,})$/)
  if (m) return { name: m[1].trim(), phone: m[2] }
  return { name: info, phone: '-' }
}

const goToStep2 = async () => {
  if (!complaintForm.value.order_no) { applyStep.value = 2; return }
  checkingDuplicate.value = true
  try {
    const res = await checkDuplicateOrder({ orderNo: complaintForm.value.order_no })
    if (res.code === 0 && res.data?.exists) {
      ElMessage.error('该订单已发起品控申请，不可重复发起')
      return
    }
    applyStep.value = 2
  } catch { applyStep.value = 2
  } finally { checkingDuplicate.value = false }
}

const selectComplaint = (item: any) => {
  const parsed = parseCustomerInfo(item.customer_info || '')
  selectedComplaint.value = { ...item, customer_name: item.customer_name || parsed.name, customer_phone: item.customer_phone || parsed.phone }
  complaintConfirmed.value = true
  complaintForm.value.order_no = item.order_no || ''
  complaintForm.value.customer_info = item.customer_info || ''
  complaintForm.value.complaint_details = item.complaint_details || ''
  complaintForm.value.customer_name = item.customer_name || parsed.name || ''
  complaintForm.value.customer_phone = item.customer_phone || parsed.phone || ''
}

const updateUserList = (val: string[]) => {
  selectedUserNames.value = val.map(id => {
    const u = availableUsers.value.find(x => x.userid === id)
    return u ? u.name : id
  })
}

const getCrmComplaintId = async (): Promise<{ id: number; isNew: boolean } | null> => {
  if (selectedComplaint.value?.crm_complaint_id)
    return { id: selectedComplaint.value.crm_complaint_id, isNew: false }
  if (complaintConfirmed.value && complaintForm.value.customer_name) {
    const res = await createComplaint({
      order_no: complaintForm.value.order_no,
      customer_info: (complaintForm.value.customer_name + ' ' + complaintForm.value.customer_phone).trim(),
      complaint_details: complaintForm.value.complaint_details,
      sg_user_id: reqPersonnelId.value || selfUserId.value,
      sg_user_name: reqPersonnelName.value || selfUserName.value,
      dpt: '',
      source: '品控申请'
    })
    if (res.code === 0 && res.data?.crm_complaint_id)
      return { id: res.data.crm_complaint_id, isNew: true }
    throw new Error(res.msg || '创建客诉失败')
  }
  return null
}

const submitApply = async () => {
  if (applyForm.value.applyLevel < 2) { ElMessage.warning('请选择投诉等级'); return }
  submitting.value = true
  try {
    const crmResult = await getCrmComplaintId()
    const userList = selectedUsers.value.map(id => {
      const u = availableUsers.value.find(x => x.userid === id)
      return { user_id: id, user_name: u ? u.name : id }
    })
    const res = await applyQualityCard({
      user_type: applyForm.value.userType,
      apply_level: applyForm.value.applyLevel,
      event_desc: complaintForm.value.complaint_details,
      customer_name: complaintForm.value.customer_name,
      customer_phone: complaintForm.value.customer_phone,
      order_no: complaintForm.value.order_no,
      crm_complaint_id: crmResult?.id ?? null,
      is_new_complaint: crmResult?.isNew ?? true,
      user_ids: userList,
      need_approval: needApproval.value
    })
    if (res.code === 0) {
      const msg = needApproval.value ? '审批已提交，等待审核' : '申请成功'
      ElMessage.success(msg)
      showApply.value = false
      fetchData()
    } else ElMessage.error(res.msg || '提交失败')
  } catch (e: any) { ElMessage.error(e.message || '提交失败')
  } finally { submitting.value = false }
}

onMounted(() => { fetchData() })
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px; }
.search-card { background: #fff; padding: 16px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.search-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.table-card { background: #fff; padding: 16px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.table-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.table-card :deep(.el-table__header-wrapper th) { background: #f8fafc; color: #475569; font-weight: 600; }
.table-card :deep(.el-table__body tr:hover td) { background: #f1f5f9 !important; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }
.event-box { padding: 10px 12px; background: #f8fafc; border-radius: 8px; color: #334155; font-size: 13px; width: 100%; }

.steps { display: flex; gap: 8px; margin-bottom: 24px; }
.step { display: flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 500; background: #f1f5f9; color: #94a3b8; }
.step.active { background: #eff6ff; color: #2563eb; }
.step.done { background: #dcfce7; color: #16a34a; }
.step-num { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%; font-size: 11px; font-weight: 700; background: currentColor; color: #fff; }
.step-content { min-height: 180px; }
.step-hint { margin-top: 12px; padding: 10px; background: #f8fafc; border-radius: 8px; color: #94a3b8; font-size: 13px; text-align: center; }
.step-actions { margin-top: 20px; padding-top: 16px; border-top: 1px solid #f1f5f9; display: flex; gap: 12px; }
.self-name-box { background: #f1f5f9; padding: 8px 14px; border-radius: 8px; font-weight: 600; color: #334155; display: inline-block; }
.info-box { background: #f8fafc; padding: 8px 14px; border-radius: 6px; color: #334155; display: inline-block; }
.section-title { font-size: 13px; font-weight: 600; color: #475569; margin: 16px 0 8px; }
.result-section { margin-top: 8px; }
.result-item { padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 8px; cursor: pointer; transition: all .15s; }
.result-item:hover { border-color: #3b82f6; }
.result-item.selected { border-color: #2563eb; background: #eff6ff; }
.result-main { display: flex; align-items: center; gap: 12px; margin-bottom: 4px; }
.order-tag { background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: #475569; font-weight: 600; }
.customer-info { font-weight: 600; color: #1e293b; font-size: 14px; }
.result-sub { font-size: 12px; color: #64748b; }
.new-complaint-section { margin-top: 16px; padding: 16px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1; }
.user-type-tag { float: right; font-size: 11px; color: #94a3b8; }

.level-selector { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.level-option { display: flex; align-items: center; gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; cursor: pointer; transition: all 0.2s; }
.level-option:hover { border-color: #3b82f6; }
.level-option.active { border-color: #3b82f6; background: #eff6ff; }
.level-indicator { min-width: 42px; padding: 6px 10px; border-radius: 8px; color: white; font-size: 12px; font-weight: 800; text-align: center; }
.level-content { flex: 1; }
.level-title { font-size: 14px; font-weight: 700; color: #1e293b; }
.level-desc { font-size: 11px; color: #64748b; }
.level-price { font-size: 13px; font-weight: 700; color: #dc2626; margin-top: 1px; }

.log-list { padding: 4px 0; max-height: 400px; overflow-y: auto; }
.log-item { display: flex; gap: 12px; padding: 12px 0; border-left: 2px solid #e2e8f0; margin-left: 6px; padding-left: 20px; position: relative; }
.log-item:last-child { border-left-color: transparent; }
.log-dot { position: absolute; left: -7px; top: 16px; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; }
.log-body { flex: 1; }
</style>
