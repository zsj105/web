<template>
  <div class="page-container">
    <div class="header-card glass-morphism">
      <div class="header-content">
        <div class="title-wrap">
          <div class="title">品控卡申请处理</div>
          <div class="subtitle">处理扣卡申请的后续操作</div>
        </div>
        <el-button v-if="userRoles.includes('管理员')" type="primary" size="small" @click="handleSyncAllApprovals" :loading="syncLoading" class="sync-btn">
          <el-icon><Refresh /></el-icon>
          同步
        </el-button>
      </div>
    </div>

    <div class="role-info" v-if="userRoles.length > 0">
      <el-tag v-for="role in userRoles" :key="role" :type="getRoleTagType(role)" size="small" class="m-r-8 m-b-8">{{ role }}</el-tag>
    </div>

    <div class="filter-bar glass-card">
      <div class="filter-row">
        <el-select v-model="filterStatus" placeholder="状态" clearable style="width: 130px;">
          <el-option label="全部" value="" />
          <el-option label="待审批" :value="0" />
          <el-option label="待确认" :value="1" />
          <el-option label="已完成" :value="2" />
          <el-option label="已取消" :value="3" />
        </el-select>
        <el-select v-model="filterUserType" placeholder="主体类型" clearable style="width: 130px;">
          <el-option label="全部" value="" />
          <el-option label="C级部门" :value="1" />
          <el-option label="私顾" :value="2" />
          <el-option label="B级" :value="3" />
        </el-select>
        <el-button type="primary" @click="fetchData">查询</el-button>
      </div>
    </div>

    <div class="table-wrapper glass-card">
      <el-table :data="applyList" size="small" border stripe v-loading="loading" style="width: 100%">
        <el-table-column label="申请时间" width="150">
          <template #default="{ row }">
            <span class="time-text">{{ formatTime(row.create_time) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="申请人" width="100">
          <template #default="{ row }">
            <span class="name">{{ row.user_name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="主体类型" width="90">
          <template #default="{ row }">
            <el-tag :type="row.user_type === 2 ? 'success' : 'primary'" size="small">
              {{ row.user_type === 1 ? 'C级' : row.user_type === 2 ? '私顾' : 'B级' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="所属部门" width="160">
          <template #default="{ row }">
            <span v-if="row.c_org_name" class="dept-text">{{ row.c_org_name }}</span>
            <span v-else-if="row.b_org_name" class="dept-text">{{ row.b_org_name }}</span>
            <span v-else class="dept-text">-</span>
          </template>
        </el-table-column>
        <el-table-column label="投诉等级" width="100">
          <template #default="{ row }">
            <el-tag :color="levelColor(row.apply_level)" size="small" effect="dark" style="color:#fff">
              {{ levelLabel(row.apply_level) }}
            </el-tag>
            <template v-if="row.confirm_level && row.confirm_level !== row.apply_level">
              <el-icon color="#94a3b8" style="margin:0 2px;vertical-align:middle"><ArrowRight /></el-icon>
              <el-tag :color="levelColor(row.confirm_level)" size="small" effect="dark" style="color:#fff">
                {{ levelLabel(row.confirm_level) }}
              </el-tag>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="事件描述" min-width="220">
          <template #default="{ row }">
            <el-tooltip :content="row.event_desc || '-'" placement="top" :show-after="300" :disabled="!row.event_desc || row.event_desc.length < 20">
              <span class="desc-cell">{{ row.event_desc || '-' }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right" v-if="userRoles.includes('管理员')">
          <template #default="{ row }">
            <el-button v-if="row.status === 1" type="primary" size="small" @click="openConfirm(row)">处理</el-button>
            <el-button v-if="row.status === 2 && row.apply_level === 1" type="warning" size="small" :disabled="row.has_reminded" @click="handleRemind(row)">{{ row.has_reminded ? '已提醒' : '提醒' }}</el-button>
            <el-button type="default" size="small" @click="openLogs(row)">日志</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="limit"
          size="small"
          background
          layout="total, prev, pager, next"
          :total="total"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <el-dialog v-model="showConfirm" title="处理" width="420px" destroy-on-close>
      <el-form :model="confirmForm" ref="confirmFormRef" label-position="top">
        <el-form-item label="事件描述">
          <div class="event-desc-box">{{ currentApply?.event_desc || '-' }}</div>
        </el-form-item>
        <el-form-item label="确认投诉等级" prop="confirm_level" :rules="[{ required: true, message: '请选择投诉等级' }]">
          <div class="level-selector">
            <div
              v-for="level in levelOptions"
              :key="level.value"
              :class="['level-option', { active: confirmForm.confirm_level === level.value }]"
              @click="confirmForm.confirm_level = level.value"
            >
              <div class="level-indicator" :style="{ background: level.color }">{{ level.cards }}张</div>
              <div class="level-content">
                <div class="level-title">{{ level.label }}</div>
                <div class="level-desc">{{ level.desc }}</div>
              </div>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="调整原因" prop="adjust_reason">
          <el-input v-model="confirmForm.adjust_reason" type="textarea" :rows="3" placeholder="选填，调整等级时说明原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showConfirm = false">取消</el-button>
        <el-button type="primary" :loading="confirmLoading" @click="handleConfirm">确认</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showLogs" title="操作日志" width="560px" destroy-on-close>
      <div v-loading="logsLoading" class="log-timeline">
        <div v-for="(log, i) in logList" :key="i" class="log-item">
          <div class="log-dot" :style="{ background: logActionColor(log.action_type) }"></div>
          <div class="log-body">
            <div class="log-header">
              <el-tag size="small" :type="logActionTag(log.action_type)">{{ logActionLabel(log.action_type) }}</el-tag>
              <span class="log-time">{{ formatTime(log.create_time) }}</span>
            </div>
            <div class="log-remark">{{ log.remark }}</div>
          </div>
        </div>
        <el-empty v-if="!logsLoading && logList.length === 0" description="暂无日志" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getApplyList, getApplyDetail, applyRemind, pollApprovals as pollQualityApprovals, confirm as confirmApply, getUserRole } from '@/api/quality-card'
import { ElMessage } from 'element-plus'
import { ArrowRight, Refresh } from '@element-plus/icons-vue'

const loading = ref(false)
const syncLoading = ref(false)
const applyList = ref([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const filterStatus = ref('')
const filterUserType = ref('')
const userRoles = ref([])
const showConfirm = ref(false)
const confirmLoading = ref(false)
const confirmFormRef = ref(null)
const currentApply = ref(null)

const confirmForm = ref({
  confirm_level: null,
  adjust_reason: ''
})

const showLogs = ref(false)
const logsLoading = ref(false)
const logList = ref([])
const logApply = ref(null)

const levelOptions = [
  { value: 1, label: '蓝色', cards: 0, desc: '无需处理意见', color: '#3b82f6' },
  { value: 2, label: '黄色', cards: 1, desc: '需要处理意见', color: '#f59e0b' },
  { value: 3, label: '橙色', cards: 2, desc: '违法违规', color: '#f97316' },
  { value: 4, label: '红色', cards: 3, desc: '群体性事件', color: '#ef4444' }
]

const statusLabel = (s) => ({ 0: '待审批', 1: '待确认', 2: '已完成', 3: '已取消' })[s] || '未知'
const statusTag = (s) => ({ 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' })[s] || 'info'
const levelLabel = (v) => ({ 1: '蓝', 2: '黄', 3: '橙', 4: '红' })[v] || '-'
const levelColor = (v) => ({ 1: '#3b82f6', 2: '#f59e0b', 3: '#f97316', 4: '#ef4444' })[v] || '#94a3b8'

const fetchData = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { page: page.value, size: limit.value }
    if (filterStatus.value) params.status = filterStatus.value

    if (filterUserType.value) params.userType = filterUserType.value
    const res = await getApplyList(params)
    applyList.value = res.data || []
    total.value = res.total || 0
  } finally {
    loading.value = false
  }
}

const handlePageChange = (val) => {
  page.value = val
  fetchData()
}

const logActionLabel = (t) => ({ 1: '提交申请', 2: '审批通过', 3: '审批驳回', 4: '确认等级', 5: '取消', 6: '提醒' })[t] || '其他'
const logActionTag = (t) => ({ 1: 'primary', 2: 'success', 3: 'danger', 4: 'warning', 5: 'info', 6: 'warning' })[t] || 'info'
const logActionColor = (t) => ({ 1: '#3b82f6', 2: '#22c55e', 3: '#ef4444', 4: '#f59e0b', 5: '#94a3b8', 6: '#f59e0b' })[t] || '#94a3b8'

const formatTime = (d) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const openLogs = async (row) => {
  logApply.value = row
  showLogs.value = true
  logsLoading.value = true
  try {
    const res = await getApplyDetail(row.id)
    if (res.data) {
      logList.value = res.data.logs || []
    } else {
      logList.value = []
    }
  } catch (err) {
    console.error('获取日志失败:', err)
    logList.value = []
  } finally {
    logsLoading.value = false
  }
}

const openConfirm = (row) => {
  currentApply.value = row
  confirmForm.value.confirm_level = row.confirm_level || row.apply_level
  confirmForm.value.adjust_reason = row.adjust_reason || ''
  showConfirm.value = true
}

const handleRemind = async (row) => {
  try {
    const res = await applyRemind({ apply_id: row.id })
    if (res.code === 0) {
      ElMessage.success('提醒记录成功')
      row.has_reminded = true
    }
  } catch (err) {
    console.error('提醒失败:', err)
  }
}

const handleSyncAllApprovals = async () => {
  syncLoading.value = true
  try {
    const res = await pollQualityApprovals()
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

const handleConfirm = async () => {
  if (!confirmFormRef.value) return
  await confirmFormRef.value.validate(async (valid) => {
    if (!valid) return
    confirmLoading.value = true
    try {
      const res = await confirmApply({
        id: currentApply.value.id,
        confirm_level: confirmForm.value.confirm_level,
        adjust_reason: confirmForm.value.adjust_reason
      })
      if (res.code === 0) {
        ElMessage.success('确认成功')
        showConfirm.value = false
        fetchData()
      }
    } finally {
      confirmLoading.value = false
    }
  })
}

const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data && res.data.roles) {
      userRoles.value = res.data.roles
    }
  } catch (err) {
    console.error('获取用户角色失败:', err)
  }
}

const getRoleTagType = (role) => {
  const map = { '私顾': 'success', 'B级': 'primary', 'C级': 'warning', '管理员': 'danger' }
  return map[role] || 'info'
}

onMounted(() => {
  fetchUserRole()
  fetchData()
})
</script>

<style scoped>
.page-container { padding: 12px; background: #f8fafc; min-height: 100vh; }
.header-card { padding: 20px; margin-bottom: 16px; }
.header-content { display: flex; justify-content: space-between; align-items: center; }
.title { font-size: 18px; font-weight: 800; color: #1e293b; }
.subtitle { font-size: 12px; color: #94a3b8; margin-top: 4px; }
.sync-btn { margin-left: auto; }

.role-info {
  margin-bottom: 16px; padding: 8px 12px; background: white;
  border-radius: 12px; display: flex; flex-wrap: wrap;
}
.m-r-8 { margin-right: 8px; }
.m-b-8 { margin-bottom: 8px; }

.filter-bar { padding: 16px; margin-bottom: 16px; border-radius: 12px; }
.filter-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }

.table-wrapper { background: white; padding: 16px; overflow: hidden; border-radius: 12px; }
.pagination-container { display: flex; justify-content: center; margin-top: 16px; }
.event-desc-box { padding: 10px 12px; background: #f8fafc; border-radius: 8px; color: #334155; font-size: 13px; line-height: 1.6; width: 100%; white-space: pre-wrap; }

.time-text { font-size: 13px; color: #475569; font-weight: 500; }
.name { font-size: 12px; font-weight: 600; color: #334155; }
.desc-cell { display: inline-block; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }

.level-selector { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.level-option {
  display: flex; align-items: center; gap: 12px;
  background: #f8fafc; border: 1px solid #e2e8f0;
  border-radius: 12px; padding: 10px; cursor: pointer; transition: all 0.2s;
}
.level-option:hover { border-color: #3b82f6; }
.level-option.active { border-color: #3b82f6; background: #eff6ff; }
.level-indicator {
  min-width: 46px; padding: 6px 10px; border-radius: 8px;
  color: white; font-size: 12px; font-weight: 800; text-align: center;
}
.level-content { flex: 1; }
.level-title { font-size: 14px; font-weight: 700; color: #1e293b; }
.level-desc { font-size: 11px; color: #64748b; margin-top: 2px; }

.glass-morphism {
  background: white; border-radius: 16px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

.log-timeline { padding: 8px 0; max-height: 400px; overflow-y: auto; }
.log-item {
  display: flex; gap: 12px; padding: 12px 0;
  border-left: 2px solid #e2e8f0; margin-left: 6px; padding-left: 20px;
  position: relative;
}
.log-item:last-child { border-left-color: transparent; }
.log-dot {
  position: absolute; left: -7px; top: 16px;
  width: 12px; height: 12px; border-radius: 50%;
  border: 2px solid #fff; box-shadow: 0 0 0 1px #e2e8f0;
}
.log-body { flex: 1; }
.log-header { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.log-time { font-size: 11px; color: #94a3b8; }
.log-remark { font-size: 13px; color: #475569; line-height: 1.5; }
</style>
