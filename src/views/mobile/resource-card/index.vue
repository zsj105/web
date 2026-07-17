<template>
  <div class="app-container">
    <!-- 头部：余额统计 (负责人负责的部门) -->
    <div class="section-title">
      <span>当前可用资源 <span class="user-badge" v-if="displayName">({{ displayName }})</span></span>
      <div class="balance-details" v-if="myPool">
        <el-tag type="success" effect="dark" class="m-r-8">普通: {{ myPool.initial_balance || 0 }}</el-tag>
        <el-tag type="warning" effect="dark">补充: {{ myPool.supplement_balance || 0 }}</el-tag>
      </div>
    </div>
    <!-- 移除原有的按部门汇总卡片展示 -->

    <!-- 历史招聘明细抽屉 -->
    <el-drawer v-model="historyDrawerShow" :title="`【${currentDept?.dept_name}】历史招聘明细`" direction="btt" size="85%" destroy-on-close>
      <div class="table-wrapper">
        <el-table :data="historyData" size="small" border stripe v-loading="historyLoading">
          <el-table-column prop="batch_no" label="批次号" width="130" fixed />
          <el-table-column prop="position_name" label="岗位" width="90" />
          <el-table-column prop="demand_user_name" label="需求人" width="80" />
          <el-table-column label="消耗" width="100">
            <template #default="{ row }">
              <div class="consume-split">
                <span v-if="row.initial_consumed > 0" class="c-init">普:{{ row.initial_consumed }}</span>
                <span v-if="row.supplement_consumed > 0" class="c-supp">补:{{ row.supplement_consumed }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="80">
            <template #default="{ row }">
              <el-tag :type="statusType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="发起时间" width="130">
            <template #default="{ row }">{{ formatTime(row.submit_time) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="80" fixed="right">
            <template #default="{ row }">
              <el-button type="info" link @click="showLogs(row)">日志</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="pagination-container" style="padding: 10px 0;">
          <el-pagination
            v-model:current-page="historyPage"
            v-model:page-size="historySize"
            size="small"
            background
            layout="total, prev, pager, next"
            :total="historyTotal"
            @current-change="loadHistoryData"
          />
        </div>
      </div>
    </el-drawer>

    <!-- 日志明细抽屉 (二级) -->
    <el-drawer v-model="logDrawerShow" title="操作日志" direction="btt" size="60%" append-to-body>
      <div v-loading="logLoading" class="log-timeline">
        <el-timeline>
          <el-timeline-item v-for="(log, index) in logs" :key="index" :timestamp="formatTime(log.create_time)">
            <div class="log-content">
              <div class="log-op">{{ log.create_name }} <span>{{ statusText(log.new_status) }}</span></div>
              <div class="log-remark">{{ log.remark }}</div>
            </div>
          </el-timeline-item>
        </el-timeline>
      </div>
    </el-drawer>

    <!-- 卡片消耗与变动明细 (PC & Mobile 响应式) -->
    <div class="records-section glass-card m-t-24">
      <div class="records-header">
        <span class="title">卡片消耗与变动明细</span>
        <el-tag type="info" size="small" class="total-count-tag" effect="plain">共 {{ recordTotal }} 笔</el-tag>
      </div>

      <!-- PC 端表格展现 -->
      <div class="pc-record-table" v-loading="recordLoading">
        <el-table :data="recordList" style="width: 100%" stripe size="default">
          <el-table-column label="变动时间" width="160">
            <template #default="{ row }">
              <span class="time-text">{{ formatTime(row.create_time) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="流水类型" width="130">
            <template #default="{ row }">
              <el-tag :type="getRecordTypeTag(row)" size="small" effect="light">
                {{ formatRecordType(row) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="变动卡数" width="110">
            <template #default="{ row }">
              <span :class="['amount-text', row.change_amount > 0 ? 'text-plus' : 'text-minus']">
                {{ row.change_amount > 0 ? '+' : '' }}{{ row.change_amount }} 张
              </span>
            </template>
          </el-table-column>
          <el-table-column label="卡片类型" width="100">
            <template #default="{ row }">
              <el-tag :type="row.card_source === 1 ? 'success' : 'warning'" size="small" effect="dark">
                {{ row.card_source === 1 ? '普通' : '补充' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="变动备注" min-width="180" show-overflow-tooltip />
        </el-table>
      </div>

      <!-- 移动端流式列表展现 -->
      <div class="mobile-record-list" v-loading="recordLoading">
        <div v-if="recordList.length === 0" class="empty-records">
          暂无变动明细
        </div>
        <div v-for="row in recordList" :key="row.id" class="mobile-record-card">
          <div class="card-top">
            <el-tag :type="getRecordTypeTag(row)" size="small" effect="light">
              {{ formatRecordType(row) }}
            </el-tag>
            <span :class="['amount-text', row.change_amount > 0 ? 'text-plus' : 'text-minus']">
              {{ row.change_amount > 0 ? '+' : '' }}{{ row.change_amount }} 张
            </span>
          </div>
          <div class="card-body">
            <div class="remark">{{ row.remark }}</div>
          </div>
          <div class="card-bottom">
            <div class="card-tags">
              <el-tag :type="row.card_source === 1 ? 'success' : 'warning'" size="small" effect="dark">
                {{ row.card_source === 1 ? '普通' : '补充' }}
              </el-tag>
            </div>
            <span class="time">{{ formatTime(row.create_time) }}</span>
          </div>
        </div>
      </div>

      <!-- 分页器 -->
      <div class="records-pagination">
        <el-pagination
          v-model:current-page="recordPage"
          v-model:page-size="recordLimit"
          size="small"
          background
          layout="total, prev, pager, next"
          :total="recordTotal"
          @current-change="handleRecordPageChange"
        />
      </div>
    </div>

    <!-- 底部预留空间 -->
    <div class="m-b-24"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getDemands, getLeaderBalances, getDemandLogs, getRecords } from '@/api/resource-card'
import { WarningFilled } from '@element-plus/icons-vue'

const loading = ref(false)
const activeDemands = ref([])

const historyDrawerShow = ref(false)
const historyLoading = ref(false)
const historyData = ref([])
const currentDept = ref(null)
const historyPage = ref(1)
const historySize = ref(10)
const historyTotal = ref(0)

const logDrawerShow = ref(false)
const logLoading = ref(false)
const logs = ref([])

const displayName = ref(localStorage.getItem('rc_uname') || '')
const userInfo = computed(() => JSON.parse(localStorage.getItem('z_userInfo') || '{}').val || {})

const leaderBalances = ref([])

const fetchData = async () => {
  loading.value = true
  try {
    const [resDem, resLeader] = await Promise.all([
      getDemands(),
      getLeaderBalances({ limit: 9999, with_pool_only: true })
    ])
    activeDemands.value = resDem.data || []
    leaderBalances.value = resLeader.data || []

    const name = displayName.value || userInfo.value.user_name
    console.log('当前用户:', name)
    await fetchRecords()
  } finally {
    loading.value = false
  }
}
const myPool = computed(() => leaderBalances.value.find(l => l.leader_name === displayName.value))
const totalBalance = computed(() => {
  if (myPool.value) return myPool.value.balance || 0
  return 0
})
const getActiveDemandCount = (deptId) => activeDemands.value.filter(d => d.dept_id === deptId).length

const showHistory = async (dept) => {
  currentDept.value = dept
  historyDrawerShow.value = true
  historyPage.value = 1
  loadHistoryData()
}

const loadHistoryData = async () => {
  historyLoading.value = true
  try {
    const res = await getDemands({ dept_id: currentDept.value.dept_id, page: historyPage.value, limit: historySize.value })
    historyData.value = res.data || []
    historyTotal.value = res.total || 0
  } finally {
    historyLoading.value = false
  }
}

const showLogs = async (row) => {
  logDrawerShow.value = true
  logLoading.value = true
  try {
    const res = await getDemandLogs(row.batch_no)
    logs.value = res.data || []
  } finally {
    logLoading.value = false
  }
}

const statusText = (s) => {
  const map = { 0: '待审批', 1: '招聘中', 2: '面试中', 5: '面试通过', 10: '已入职', '-1': '已撤回', '-2': '已驳回' }
  return map[s] || '进行中'
}

const statusType = (s) => {
  if (s >= 10) return 'success'
  if (s < 0) return 'danger'
  return 'warning'
}

const formatTime = (d) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

// 资源卡流水记录相关定义
const recordList = ref([])
const recordTotal = ref(0)
const recordPage = ref(1)
const recordLimit = ref(10)
const recordLoading = ref(false)

const fetchRecords = async () => {
  recordLoading.value = true
  try {
    const res = await getRecords({ leader_name: displayName.value || '', page: recordPage.value, limit: recordLimit.value })
    recordList.value = res.data || []
    recordTotal.value = res.total || 0
  } catch (err) {
    console.error('获取流水失败:', err)
  } finally {
    recordLoading.value = false
  }
}

const handleRecordPageChange = (val) => {
  recordPage.value = val
  fetchRecords()
}

const formatRecordType = (row) => {
  const typeMap = {
    1: row.change_amount > 0 ? '分配领卡/归还' : '手动扣卡',
    2: '审批扣卡',
    3: '撤回扣罚'
  }
  return typeMap[row.change_type] || (row.change_amount > 0 ? '资源增加' : '资源扣减')
}

const getRecordTypeTag = (row) => {
  if (row.change_amount > 0) return 'success'
  if (row.change_type === 2) return 'primary'
  return 'danger'
}

onMounted(fetchData)
</script>

<style scoped>
.app-container {
  padding: 16px;
  background-color: #f1f5f9;
  min-height: 100vh;
}

.section-title {
  font-size: 14px;
  font-weight: 700;
  color: #64748b;
  margin-bottom: 12px;
  padding-left: 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.user-badge { color: #3b82f6; font-size: 13px; font-weight: 800; }
.balance-details { display: flex; align-items: center; }
.m-r-8 { margin-right: 8px; }
.consume-split { display: flex; flex-direction: column; gap: 2px; }
.c-init { font-size: 11px; color: #10b981; font-weight: 700; }
.c-supp { font-size: 11px; color: #f59e0b; font-weight: 700; }
.total-balance-tag {
  background: #3b82f6;
  color: white;
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 500;
}
.total-balance-tag .num { font-weight: 800; font-size: 14px; margin-left: 2px; }

.stats-row { margin-bottom: 12px; }
.m-b-12 { margin-bottom: 12px; }

.glass-card {
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.8);
}

.balance-card { padding: 12px; transition: all 0.3s; }
.warning-border { border: 1.5px solid #fca5a5; background: #fffafb; }

.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.dept-label { font-weight: 700; color: #334155; font-size: 13px; }
.warning-icon { color: #ef4444; font-size: 16px; }

.balance-main { display: flex; align-items: baseline; gap: 4px; }
.balance-main .num { font-size: 24px; font-weight: 800; color: #3b82f6; }
.balance-main .unit { font-size: 11px; color: #94a3b8; }
.dept-stats { font-size: 11px; color: #64748b; margin-top: 6px; }
.dept-stats .val { font-weight: 700; color: #1e293b; }

.card-footer { 
  margin-top: 12px; 
  padding-top: 8px; 
  border-top: 1px dashed #e2e8f0;
  display: flex;
  justify-content: flex-end;
}

.quick-actions { margin: 24px 0; }
.apply-main-btn { 
  width: 100%; 
  height: 54px; 
  font-size: 18px; 
  font-weight: 800; 
  border-radius: 16px;
  box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.3);
}

.dashboard-footer { padding: 16px; }
.dashboard-footer .title { font-size: 14px; font-weight: 700; color: #64748b; margin-bottom: 16px; }
.summary-stats { display: flex; justify-content: space-around; }
.stat-item { display: flex; flex-direction: column; align-items: center; }
.stat-item .val { font-size: 22px; font-weight: 800; color: #1e293b; }
.stat-item .lab { font-size: 12px; color: #94a3b8; }

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 10px;
}

.m-t-24 { margin-top: 24px; }
.records-section {
  padding: 20px;
  margin-bottom: 24px;
}
.records-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.records-header .title {
  font-size: 16px;
  font-weight: 800;
  color: #1e293b;
}
.total-count-tag {
  font-weight: 600;
}
.pc-record-table {
  display: block;
}
.mobile-record-list {
  display: none;
}

/* 移动端卡片样式 */
.empty-records {
  text-align: center;
  color: #94a3b8;
  padding: 30px 0;
  font-size: 14px;
}
.mobile-record-card {
  background: #f8fafc;
  border: 1px solid #f1f5f9;
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  transition: transform 0.2s, box-shadow 0.2s;
}
.mobile-record-card:active {
  transform: scale(0.98);
  box-shadow: 0 1px 2px rgba(0,0,0,0.01);
}
.mobile-record-card .card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.amount-text {
  font-weight: 800;
  font-size: 15px;
}
.text-plus {
  color: #10b981;
}
.text-minus {
  color: #ef4444;
}
.mobile-record-card .card-body {
  margin-bottom: 8px;
}
.mobile-record-card .card-body .remark {
  font-size: 13px;
  color: #475569;
  line-height: 1.4;
  word-break: break-all;
}
.mobile-record-card .card-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px dashed #e2e8f0;
  padding-top: 8px;
}
.mobile-record-card .card-bottom .time {
  font-size: 11px;
  color: #94a3b8;
}
.time-text {
  font-size: 13px;
  color: #475569;
  font-weight: 500;
}
.records-pagination {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .app-container { padding: 12px; }
  .pc-record-table {
    display: none;
  }
  .mobile-record-list {
    display: block;
  }
  .records-section {
    padding: 14px;
  }
}
</style>
