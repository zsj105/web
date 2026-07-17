<template>
  <div class="page-container">
    <div class="header-card glass-morphism">
      <div class="header-content">
        <div class="title-wrap">
          <div class="title">资源卡分配</div>
          <div class="subtitle">查看余额及发放招聘资源卡</div>
        </div>
        <el-button type="primary" size="large" @click="showAllocate = true" class="action-btn">
          <el-icon><Plus /></el-icon>发放资源卡
        </el-button>
        <el-button type="danger" size="large" @click="openPenalty" class="action-btn">
          <el-icon><Minus /></el-icon>罚扣资源卡
        </el-button>
      </div>
    </div>

    <div class="search-bar">
      <div class="search-row">
        <el-input 
          v-model="searchName" 
          placeholder="搜索负责人..." 
          clearable 
          @clear="filterData" 
          @keyup.enter="filterData"
          @input="debounceFilter"
          :prefix-icon="Search" 
          style="flex: 1; max-width: 200px;"
        />
        <div class="time-filter">
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" @change="fetchData" style="width: 260px;" />
          <el-button @click="clearDate" link>清除</el-button>
        </div>
      </div>
    </div>
    
    <!-- 移动端：卡片式列表 -->
    <div v-if="isMobile" class="card-list">
      <Transition name="list-fade">
        <div v-if="loading || searchLoading" key="loading">
          <div class="loading-placeholder">
            <div class="placeholder-card" v-for="i in 3" :key="i"></div>
          </div>
        </div>
        <div v-else key="content">
          <div 
            v-for="(item, index) in leaders" 
            :key="item.leader_name"
            class="leader-card"
          >
            <div class="card-header">
              <div class="leader-info">
                <div class="avatar">{{ item.leader_name.substring(0,1) }}</div>
                <span class="name">{{ item.leader_name }}</span>
              </div>
              <el-button link type="primary" @click="viewHistory(item)">明细</el-button>
            </div>
            
            <div class="card-body">
              <div class="balance-section">
                <div class="balance-item balance-available">
                  <div class="balance-header">
                    <span class="balance-label">可用余额</span>
                  </div>
                  <div class="balance-tags">
                    <span class="tag tag-init">初 {{ item.initial_balance }}</span>
                    <span class="tag tag-supp">补 {{ item.supplement_balance }}</span>
                  </div>
                  <div class="balance-total">总计: {{ item.balance }}</div>
                </div>
                
                <div class="balance-item balance-consumed">
                  <div class="balance-header">
                    <span class="balance-label">已消耗</span>
                  </div>
                  <div class="balance-tags">
                    <span class="tag tag-info">初 {{ item.initial_consumed || 0 }}</span>
                    <span class="tag tag-danger">补 {{ item.supplement_consumed || 0 }}</span>
                  </div>
                </div>
              </div>
              
              <div class="money-row">
                <el-icon><Money /></el-icon>
                <span>消耗金额: ¥{{ (item.consumed_money || 0).toLocaleString() }}</span>
              </div>
            </div>
          </div>
          <el-empty v-if="leaders.length === 0" description="暂无数据" :image-size="100" />
        </div>
      </Transition>
    </div>

    <!-- PC端：保留表格 -->
    <div v-else class="table-wrapper glass-card">
      <el-table :data="leaders" size="small" border stripe v-loading="loading" style="width: 100%">
        <el-table-column label="负责人" width="100" fixed>
          <template #default="{ row }">
            <div class="leader-info">
              <div class="small-avatar">{{ row.leader_name.substring(0,1) }}</div>
              <span class="name">{{ row.leader_name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="可用余额" width="160">
          <template #default="{ row }">
            <div class="balance-split">
              <el-tag size="small" type="success">初始: {{ row.initial_balance }}</el-tag>
              <el-tag size="small" type="warning">补充: {{ row.supplement_balance }}</el-tag>
            </div>
            <div class="total-bal">总计: {{ row.balance }}</div>
          </template>
        </el-table-column>
        <el-table-column label="已消耗" width="140">
          <template #default="{ row }">
            <div class="balance-split">
              <el-tag size="small" type="info">初始: {{ row.initial_consumed || 0 }}</el-tag>
              <el-tag size="small" type="danger">补充: {{ row.supplement_consumed || 0 }}</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="消耗金额" width="100">
          <template #default="{ row }">
            <span class="consume-text">¥{{ (row.consumed_money || 0).toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewHistory(row)">明细</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 发放弹窗 -->
    <el-dialog v-model="showAllocate" title="发放招聘资源卡" width="90%" class="mobile-dialog" destroy-on-close>
      <AllocateForm @success="handleSuccess" />
    </el-dialog>

    <!-- 明细抽屉 -->
    <el-drawer v-model="showHistory" :title="`【${currentLeader?.leader_name}】资源卡流水`" direction="rtl" size="80%" class="mobile-full-drawer">
      <!-- 部门消耗统计 -->
      <div class="dept-stats-section" v-if="deptStats.length > 0">
        <div class="stats-title">各部门消耗统计</div>
        <div class="stats-list">
          <div v-for="stat in deptStats" :key="stat.dept_id" class="stat-item">
            <div class="stat-dept">{{ stat.dept_name || '未分类' }}</div>
            <div class="stat-count">
              <span class="stat-total">{{ stat.consume_count }} 张</span>
              <span class="stat-detail">初{{ stat.initial_consumed || 0 }}/补{{ stat.supplement_consumed || 0 }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 流水列表 -->
      <RecordList :leaderName="currentLeader?.leader_name" :startTime="dateRange?.[0] || ''" :endTime="dateRange?.[1] || ''" />
    </el-drawer>

    <!-- 罚扣弹窗 -->
    <el-dialog v-model="showPenaltyDialog" title="罚扣资源卡" width="90%" class="mobile-dialog" destroy-on-close>
      <div class="penalty-form">
        <el-form :model="penaltyForm" label-position="top">
          <el-form-item label="选择对象" required>
            <el-select v-model="penaltyForm.leader_name" placeholder="点击选择" style="width: 100%" filterable @change="onLeaderChange">
              <el-option v-for="item in penaltyLeaders" :key="item.leader_name" :label="item.leader_name" :value="item.leader_name" />
            </el-select>
          </el-form-item>
          <el-form-item label="当前余额">
            <div class="balance-detail-info">
              <el-tag size="small" type="success">初始卡: {{ penaltyForm.initial_balance || 0 }}</el-tag>
              <el-tag size="small" type="warning">补充卡: {{ penaltyForm.supplement_balance || 0 }}</el-tag>
              <div class="total-hint">总可用: {{ penaltyForm.balance || 0 }}</div>
            </div>
          </el-form-item>
          <el-form-item label="罚扣张数" required>
            <div class="amount-stepper">
              <el-input-number v-model="penaltyForm.amount" :min="1" :max="999" style="width: 100%" />
              <div class="quick-btns">
                <el-tag @click="penaltyForm.amount = 5" class="pointer">+5</el-tag>
                <el-tag @click="penaltyForm.amount = 10" class="pointer">+10</el-tag>
              </div>
            </div>
          </el-form-item>
          <el-form-item label="罚扣原因" required>
            <el-input v-model="penaltyForm.remark" type="textarea" :rows="3" placeholder="请输入罚扣原因..." />
          </el-form-item>
          <div class="submit-section">
            <el-button type="danger" :loading="penaltyLoading" @click="handlePenalty" class="main-submit-btn">确认罚扣</el-button>
          </div>
        </el-form>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import AllocateForm from './modules/AllocateForm.vue'
import RecordList from './modules/RecordList.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Minus, Search, Money } from '@element-plus/icons-vue'
import { getLeaderBalances, getLeaderDeptStats, manualDeduct } from '@/api/resource-card'
import { useResponsive } from '@/composables/useResponsive'
import { useUserStore } from '@/store/user'
import { useRouter } from 'vue-router'

const { isMobile } = useResponsive()
const userStore = useUserStore()
const router = useRouter()

const loading = ref(false)
const searchLoading = ref(false)
const showAllocate = ref(false)
const showHistory = ref(false)
const allLeaders = ref([])
const leaders = ref([])
const currentLeader = ref(null)
const searchName = ref('')
const dateRange = ref(null)
const deptStats = ref([]) // 部门消耗统计

let debounceTimer = null
const debounceFilter = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  searchLoading.value = true
  debounceTimer = setTimeout(() => {
    filterData()
    searchLoading.value = false
  }, 150)
}

const clearDate = () => {
  dateRange.value = null
  filterData()
}

const fetchData = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { limit: 9999, with_pool_only: true }
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_time = dateRange.value[0]
      params.end_time = dateRange.value[1] + ' 23:59:59'
    }
    const res = await getLeaderBalances(params)
    allLeaders.value = res.data || []
    filterData()
  } finally {
    loading.value = false
  }
}

const filterData = () => {
  let filtered = [...allLeaders.value]
  if (searchName.value) {
    const keyword = searchName.value.toLowerCase().trim()
    filtered = filtered.filter(item => 
      item.leader_name.toLowerCase().includes(keyword)
    )
  }
  leaders.value = filtered
}

const viewHistory = async (item) => {
  currentLeader.value = item
  showHistory.value = true
  
  // 获取部门消耗统计
  try {
    const params: Record<string, any> = { leader_name: item.leader_name }
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_time = dateRange.value[0]
      params.end_time = dateRange.value[1] + ' 23:59:59'
    }
    const res = await getLeaderDeptStats(params)
    deptStats.value = res.data || []
  } catch (err) {
    console.error('获取部门统计失败:', err)
    deptStats.value = []
  }
}

const handleSuccess = () => {
  showAllocate.value = false
  fetchData()
}

const showPenaltyDialog = ref(false)
const penaltyLoading = ref(false)
const penaltyLeaders = ref([])
const penaltyForm = ref({
  leader_id: '',
  leader_name: '',
  balance: 0,
  initial_balance: 0,
  supplement_balance: 0,
  amount: 1,
  remark: ''
})

const openPenalty = async () => {
  const res = await getLeaderBalances({ limit: 9999, with_pool_only: true })
  penaltyLeaders.value = res.data || []
  penaltyForm.value = { leader_id: '', leader_name: '', balance: 0, initial_balance: 0, supplement_balance: 0, amount: 1, remark: '' }
  showPenaltyDialog.value = true
}

const onLeaderChange = (name) => {
  const leader = penaltyLeaders.value.find(l => l.leader_name === name)
  penaltyForm.value.leader_id = leader?.leader_id ?? ''
  penaltyForm.value.balance = leader?.balance ?? 0
  penaltyForm.value.initial_balance = leader?.initial_balance ?? 0
  penaltyForm.value.supplement_balance = leader?.supplement_balance ?? 0
}

const handlePenalty = async () => {
  if (!penaltyForm.value.leader_name) {
    ElMessage.warning('请选择负责人')
    return
  }
  if (!penaltyForm.value.remark) {
    ElMessage.warning('请填写罚扣原因')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确认对【${penaltyForm.value.leader_name}】罚扣 ${penaltyForm.value.amount} 张资源卡？`,
      '确认罚扣',
      { confirmButtonText: '确认罚扣', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  penaltyLoading.value = true
  try {
    const res = await manualDeduct({
      leader_id: penaltyForm.value.leader_id,
      leader_name: penaltyForm.value.leader_name,
      amount: penaltyForm.value.amount,
      remark: penaltyForm.value.remark
    })
    if (res.code === 0) {
      ElMessage.success('罚扣成功')
      showPenaltyDialog.value = false
      fetchData()
    } else {
      ElMessage.error(res.msg || '罚扣失败')
    }
  } finally {
    penaltyLoading.value = false
  }
}

onMounted(() => {
  userStore.fetchRcRole()
  fetchData()
})
</script>

<style scoped>
.page-container { padding: 12px; background: #f8fafc; min-height: 100vh; }
.header-card { padding: 20px; margin-bottom: 16px; }
.header-content { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.title { font-size: 18px; font-weight: 800; color: #1e293b; }
.subtitle { font-size: 12px; color: #94a3b8; margin-top: 4px; }

.action-btn { border-radius: 12px; font-weight: 700; height: 40px; font-size: 14px; }

/* 移动端卡片列表 */
.card-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
}

.leader-card {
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

.leader-card:hover {
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.15);
  transform: translateY(-2px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
  padding-bottom: 14px;
  border-bottom: 1px dashed #e2e8f0;
}

.leader-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar { 
  width: 42px; 
  height: 42px; 
  border-radius: 50%; 
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white; 
  display: flex; 
  align-items: center; 
  justify-content: center;
  font-weight: 800; 
  font-size: 18px;
}

.name {
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.balance-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.balance-item {
  background: #f8fafc;
  border-radius: 12px;
  padding: 12px;
}

.balance-header {
  margin-bottom: 8px;
}

.balance-label {
  font-size: 11px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.balance-tags {
  display: flex;
  gap: 6px;
  margin-bottom: 6px;
}

.balance-tags .tag {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
}

.balance-tags .tag-init {
  background: #ecfdf5;
  color: #059669;
}

.balance-tags .tag-supp {
  background: #fffbeb;
  color: #d97706;
}

.balance-tags .tag-info {
  background: #f1f5f9;
  color: #64748b;
}

.balance-tags .tag-danger {
  background: #fef2f2;
  color: #dc2626;
}

.balance-total {
  font-size: 14px;
  font-weight: 800;
  color: #1e293b;
}

.balance-consumed .balance-total {
  color: #64748b;
  font-size: 13px;
  font-weight: 600;
}

.money-row {
  display: flex;
  align-items: center;
  gap: 6px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  padding: 10px 14px;
  border-radius: 10px;
}

.money-row .el-icon {
  color: #d97706;
  font-size: 16px;
}

.money-row span {
  font-size: 14px;
  font-weight: 700;
  color: #92400e;
}

/* PC端表格 */
.table-wrapper { 
  background: white; 
  padding: 4px; 
  overflow: hidden;
  border-radius: 12px;
}

.search-bar {
  background: white;
  padding: 0 16px 16px 16px;
}

.search-bar :deep(.el-input__wrapper) {
  border-radius: 24px;
  padding: 4px 16px;
}

.search-bar :deep(.el-input__wrapper .el-input__inner) {
  height: 36px;
}

.search-bar :deep(.el-input-group__append) {
  border-radius: 24px;
  background: #3b82f6;
  border-color: #3b82f6;
  margin-left: 8px;
}

.search-bar :deep(.el-input-group__append .el-button) {
  color: white;
  font-weight: 600;
  background: transparent;
  border: none;
}

.search-bar :deep(.el-input-group__append .el-button:hover) {
  color: #93c5fd;
}

.search-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.time-filter {
  display: flex;
  align-items: center;
  gap: 8px;
}

.consume-text {
  color: #ef4444;
  font-weight: 600;
}

.balance-split { display: flex; gap: 4px; margin-bottom: 4px; }
.total-bal { font-size: 11px; color: #94a3b8; font-weight: 700; }
.balance-detail-info { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; background: #f1f5f9; padding: 12px; border-radius: 8px; width: 100%; margin-top: 4px; }
.total-hint { font-size: 13px; font-weight: 800; color: #475569; margin-left: auto; }

:deep(.el-table) { font-size: 12px; }
:deep(.el-table .cell) { padding: 0 4px; white-space: nowrap; }

.glass-morphism {
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

.glass-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

:deep(.mobile-dialog) { border-radius: 20px; }
:deep(.mobile-full-drawer) { border-radius: 20px 20px 0 0; }

/* 部门消耗统计样式 */
.dept-stats-section {
  padding: 12px;
  margin: 0 12px 12px;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.stats-title {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
  margin-bottom: 10px;
}

.stats-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: white;
  border-radius: 8px;
}

.stat-dept {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

.stat-count {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.stat-total {
  font-size: 14px;
  font-weight: 800;
  color: #3b82f6;
}

.stat-detail {
  font-size: 10px;
  color: #94a3b8;
}

.penalty-form { padding: 4px; }
.penalty-form .amount-stepper { display: flex; flex-direction: column; gap: 8px; }
.penalty-form .quick-btns { display: flex; gap: 8px; }
.penalty-form .pointer { cursor: pointer; }
.penalty-form .submit-section { margin-top: 32px; }
.penalty-form .main-submit-btn { width: 100%; height: 50px; border-radius: 16px; font-size: 16px; font-weight: 800; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }

/* 整体淡入淡出动画 */
.list-fade-enter-active,
.list-fade-leave-active {
  transition: opacity 0.15s ease;
}

.list-fade-enter-from,
.list-fade-leave-to {
  opacity: 0;
}

/* 骨架屏样式 */
.loading-placeholder {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.placeholder-card {
  background: white;
  border-radius: 16px;
  padding: 16px;
  height: 180px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
