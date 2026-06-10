<template>
  <div class="page-container">
    <div class="search-card">
      <el-form :inline="true" size="small">
        <el-form-item label="状态">
          <el-select v-model="filterStatus" placeholder="全部" clearable style="width:120px" @change="fetchData">
            <el-option label="待审批" :value="0" />
            <el-option label="待确认" :value="1" />
            <el-option label="已完成" :value="2" />
            <el-option label="已取消" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="主体类型">
          <el-select v-model="filterUserType" placeholder="全部" clearable style="width:120px" @change="fetchData">
            <el-option label="C级" :value="1" />
            <el-option label="私顾" :value="2" />
            <el-option label="B级" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchData">查询</el-button>
          <el-button v-if="userRoles.includes('管理员')" @click="handleSync" :loading="syncLoading">同步</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-card">
      <el-table :data="applyList" stripe v-loading="loading" size="small" empty-text="暂无申请">
        <el-table-column label="时间" width="150">
          <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
        </el-table-column>
        <el-table-column prop="user_name" label="申请人" width="100" />
        <el-table-column label="主体类型" width="90">
          <template #default="{ row }">
            <el-tag :type="row.user_type === 2 ? 'success' : 'primary'" size="small">
              {{ row.user_type === 1 ? 'C级' : row.user_type === 2 ? '私顾' : 'B级' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="所属部门" width="160">
          <template #default="{ row }">{{ row.c_org_name || row.b_org_name || '-' }}</template>
        </el-table-column>
        <el-table-column label="投诉等级" width="130">
          <template #default="{ row }">
            <el-tag :color="levelColor(row.apply_level)" size="small" effect="dark" style="color:#fff">{{ levelLabel(row.apply_level) }}</el-tag>
            <template v-if="row.confirm_level && row.confirm_level !== row.apply_level">
              <span style="margin:0 4px;color:#94a3b8">→</span>
              <el-tag :color="levelColor(row.confirm_level)" size="small" effect="dark" style="color:#fff">{{ levelLabel(row.confirm_level) }}</el-tag>
            </template>
          </template>
        </el-table-column>
        <el-table-column prop="event_desc" label="事件描述" min-width="200" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right" v-if="userRoles.includes('管理员')">
          <template #default="{ row }">
            <el-button v-if="row.status === 1" type="primary" size="small" @click="openConfirm(row)">处理</el-button>
            <el-button v-if="row.status === 2 && row.apply_level === 1" type="warning" size="small" :disabled="row.has_reminded" @click="handleRemind(row)">
              {{ row.has_reminded ? '已提醒' : '提醒' }}
            </el-button>
            <el-button size="small" @click="openLogs(row)">日志</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize" background layout="total, prev, pager, next" :total="total" @current-change="fetchData" />
      </div>
    </div>

    <el-dialog v-model="showConfirm" title="处理申请" width="480px" destroy-on-close>
      <el-form :model="confirmForm" ref="confirmFormRef" label-position="top" size="small">
        <el-form-item label="事件描述">
          <div class="event-box">{{ currentApply?.event_desc || '-' }}</div>
        </el-form-item>
        <el-form-item label="确认等级" prop="confirm_level">
          <div class="level-selector">
            <div v-for="lv in levelOptions" :key="lv.value" :class="['level-option', { active: confirmForm.confirm_level === lv.value }]" @click="confirmForm.confirm_level = lv.value">
              <div class="level-indicator" :style="{ background: lv.color }">{{ lv.cards }}张</div>
              <div class="level-content">
                <div class="level-title">{{ lv.label }}</div>
                <div class="level-desc">{{ lv.desc }}</div>
              </div>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input v-model="confirmForm.adjust_reason" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showConfirm = false">取消</el-button>
        <el-button type="primary" :loading="confirmLoading" @click="handleConfirm">确认</el-button>
      </template>
    </el-dialog>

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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getApplyList, getApplyDetail, applyRemind, pollApprovals as pollQualityApprovals, confirm as confirmApply, getUserRole } from '@/api/quality-card'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const syncLoading = ref(false)
const applyList = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const filterStatus = ref<number | null>(null)
const filterUserType = ref<number | null>(null)
const userRoles = ref<string[]>([])
const showConfirm = ref(false)
const confirmLoading = ref(false)
const confirmFormRef = ref<any>(null)
const currentApply = ref<any>(null)
const confirmForm = ref({ confirm_level: 1, adjust_reason: '' })
const showLog = ref(false)
const logLoading = ref(false)
const logList = ref<any[]>([])

const levelOptions = [
  { value: 1, label: '蓝色', cards: 0, desc: '无需处理意见', color: '#3b82f6' },
  { value: 2, label: '黄色', cards: 1, desc: '需要处理意见', color: '#f59e0b' },
  { value: 3, label: '橙色', cards: 2, desc: '涉及违法违规', color: '#f97316' },
  { value: 4, label: '红色', cards: 3, desc: '群体性事件', color: '#ef4444' },
]

const statusLabel = (s: number) => ({ 0: '待审批', 1: '待确认', 2: '已完成', 3: '已取消' })[s] || '未知'
const statusTag = (s: number) => ({ 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' })[s] || 'info'
const levelLabel = (v: number) => ({ 1: '蓝', 2: '黄', 3: '橙', 4: '红' })[v] || '-'
const levelColor = (v: number) => ({ 1: '#3b82f6', 2: '#f59e0b', 3: '#f97316', 4: '#ef4444' })[v] || '#94a3b8'
const logActionLabel = (t: number) => ({ 1: '提交', 2: '审批通过', 3: '驳回', 4: '确认', 5: '取消', 6: '提醒' })[t] || '其他'
const logActionTag = (t: number) => ({ 1: 'primary', 2: 'success', 3: 'danger', 4: 'warning', 5: 'info', 6: 'warning' })[t] || 'info'
const logActionColor = (t: number) => ({ 1: '#3b82f6', 2: '#22c55e', 3: '#ef4444', 4: '#f59e0b', 5: '#94a3b8', 6: '#f59e0b' })[t] || '#94a3b8'

const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const fetchData = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { page: page.value, size: pageSize.value }
    if (filterStatus.value !== null) params.status = filterStatus.value
    if (filterUserType.value !== null) params.userType = filterUserType.value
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

const openConfirm = (row: any) => {
  currentApply.value = row
  confirmForm.value = { confirm_level: row.confirm_level || row.apply_level, adjust_reason: row.adjust_reason || '' }
  showConfirm.value = true
}

const handleConfirm = async () => {
  confirmLoading.value = true
  try {
    const res = await confirmApply({ id: currentApply.value.id, confirm_level: confirmForm.value.confirm_level, adjust_reason: confirmForm.value.adjust_reason })
    if (res.code === 0) { ElMessage.success('确认成功'); showConfirm.value = false; fetchData() }
  } finally { confirmLoading.value = false }
}

const handleRemind = async (row: any) => {
  try {
    const res = await applyRemind({ apply_id: row.id })
    if (res.code === 0) { ElMessage.success('提醒成功'); row.has_reminded = true }
  } catch {}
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

const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data?.roles) userRoles.value = res.data.roles
  } catch {}
}

onMounted(() => { fetchUserRole(); fetchData() })
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px; }
.search-card { background: #fff; padding: 16px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); transition: all .2s ease; }
.search-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.search-card .el-button { border-radius: 4px; font-weight: 500; }
.table-card { background: #fff; padding: 16px 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.08); transition: all .2s ease; }
.table-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,.1); }
.table-card :deep(.el-table__header-wrapper th) { background: #f8fafc; color: #475569; font-weight: 600; }
.table-card :deep(.el-table__body tr:hover td) { background: #f1f5f9 !important; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }
.pagination-wrap .el-pagination { --el-pagination-button-gap: 2px; }
.event-box { padding: 10px 12px; background: #f8fafc; border-radius: 8px; color: #334155; font-size: 13px; width: 100%; }
.level-selector { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.level-option { display: flex; align-items: center; gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px; cursor: pointer; transition: all 0.2s; }
.level-option:hover { border-color: #3b82f6; }
.level-option.active { border-color: #3b82f6; background: #eff6ff; }
.level-indicator { min-width: 46px; padding: 6px 10px; border-radius: 8px; color: white; font-size: 12px; font-weight: 800; text-align: center; }
.level-content { flex: 1; }
.level-title { font-size: 14px; font-weight: 700; color: #1e293b; }
.level-desc { font-size: 11px; color: #64748b; margin-top: 2px; }
.log-list { padding: 4px 0; max-height: 400px; overflow-y: auto; }
.log-item { display: flex; gap: 12px; padding: 12px 0; border-left: 2px solid #e2e8f0; margin-left: 6px; padding-left: 20px; position: relative; }
.log-item:last-child { border-left-color: transparent; }
.log-dot { position: absolute; left: -7px; top: 16px; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; }
.log-body { flex: 1; }
</style>
