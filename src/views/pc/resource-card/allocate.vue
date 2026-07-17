<template>
  <div class="page-container">
    <div class="search-card">
      <el-form :inline="true" size="small">
        <el-form-item label="负责人">
          <el-input v-model="searchName" placeholder="搜索负责人" clearable @clear="filterData" />
        </el-form-item>
        <el-form-item label="日期范围">
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" @change="fetchData" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="showAllocateForm">发放资源卡</el-button>
          <el-button v-if="userStore.rcRole === 'operator'" type="warning" @click="showSilentOps">暗箱操作</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-card">
      <el-table :data="filteredLeaders" v-loading="loading" empty-text="暂无负责人数据" size="small" :cell-style="{ textAlign: 'center' }" :header-cell-style="{ textAlign: 'center' }">
        <el-table-column label="负责人" width="120">
          <template #default="{ row }">
            <div class="leader-cell">
              <div class="leader-avatar">{{ (row.leader_name || '?').slice(0, 1) }}</div>
              <div class="leader-name">{{ row.leader_name }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="可用余额" width="170">
          <template #default="{ row }">
            <div class="tag-stack">
              <div class="tag-row">
                <span class="mini-tag tag-init">初始: {{ row.initial_balance ?? 0 }}</span>
                <span class="mini-tag tag-supp">补充: {{ row.supplement_balance ?? 0 }}</span>
              </div>
              <div class="tag-total">总计: {{ row.balance ?? 0 }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="已消耗" width="160">
          <template #default="{ row }">
            <div class="tag-stack">
              <div class="tag-row">
                <span class="mini-tag tag-consumed-init">初始: {{ row.initial_consumed ?? 0 }}</span>
                <span class="mini-tag tag-consumed-supp">补充: {{ row.supplement_consumed ?? 0 }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="消耗金额" width="120">
          <template #default="{ row }">
            <span class="amount-red">¥{{ formatMoney(row.consumed_money ?? 0) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="viewHistory(row)">明细</el-button>
            <el-button type="danger" link size="small" @click="openDeduct(row)">罚扣</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="allocateShow" title="发放招聘资源卡" width="480px" destroy-on-close align-center>
      <div class="alloc-form">
        <div class="form-label required">资源卡类型</div>
        <div class="card-type-row">
          <div class="card-option" :class="{ active: allocateForm.card_type === 1, blue: true }" @click="allocateForm.card_type = 1">
            <div class="card-icon"><el-icon><Tickets /></el-icon></div>
            <div class="card-name">初始资源卡</div>
            <div class="card-price">¥600/张</div>
          </div>
          <div class="card-option" :class="{ active: allocateForm.card_type === 2, orange: true }" @click="allocateForm.card_type = 2">
            <div class="card-icon"><el-icon><Star /></el-icon></div>
            <div class="card-name">补充资源卡</div>
            <div class="card-price">¥900/张</div>
          </div>
        </div>

        <div class="form-label required">分配对象</div>
        <el-select v-model="allocateForm.leader_id" placeholder="点击选择" class="full-width" filterable clearable>
          <el-option v-for="l in allLeaders" :key="l.leader_id" :label="l.leader_name" :value="l.leader_id" />
        </el-select>

        <div class="form-label required">发放张数</div>
        <el-input-number v-model="allocateForm.amount" :min="1" :max="999" controls-position="right" class="full-width" />
        <div class="quick-row">
          <el-button size="small" plain @click="allocateForm.amount = Math.min((allocateForm.amount || 0) + 5, 999)">+5</el-button>
          <el-button size="small" plain @click="allocateForm.amount = Math.min((allocateForm.amount || 0) + 10, 999)">+10</el-button>
        </div>

        <div class="form-label">发放说明</div>
        <el-input v-model="allocateForm.remark" type="textarea" :rows="3" placeholder="请输入分配原因或特别说明..." class="full-width" />

        <el-button type="primary" :loading="allocateLoading" class="submit-btn" @click="submitAllocate">确认发放</el-button>
      </div>
    </el-dialog>

    <el-dialog v-model="deductShow" title="罚扣" width="440px" destroy-on-close align-center>
      <div class="deduct-form">
        <div class="deduct-info">
          <div class="deduct-avatar">{{ (deductForm.leader_name || '?').slice(0, 1) }}</div>
          <div class="deduct-meta">
            <div class="deduct-name">{{ deductForm.leader_name }}</div>
            <div class="deduct-balance">
              <span class="mini-tag tag-init">初始 {{ deductForm.initial_balance }}</span>
              <span class="mini-tag tag-supp">补充 {{ deductForm.supplement_balance }}</span>
            </div>
          </div>
        </div>

        <div class="form-label required">扣卡数量</div>
        <el-input-number v-model="deductForm.amount" :min="1" :max="deductForm.balance || 999" controls-position="right" class="full-width" />

        <div class="form-label required">扣卡原因</div>
        <el-input v-model="deductForm.remark" type="textarea" :rows="3" placeholder="请输入扣卡原因..." class="full-width" />

        <el-button type="danger" :loading="deductLoading" class="submit-btn" @click="submitDeduct">确认罚扣</el-button>
      </div>
    </el-dialog>

    <el-dialog v-model="silentShow" title="暗箱操作" width="520px" destroy-on-close align-center>
      <div class="silent-tabs">
        <div class="silent-tab-header">
          <div class="silent-tab-item" :class="{ active: silentTab === 'allocate' }" @click="silentTab = 'allocate'">分发卡片</div>
          <div class="silent-tab-item" :class="{ active: silentTab === 'deduct' }" @click="silentTab = 'deduct'">罚扣卡片</div>
        </div>

        <div v-show="silentTab === 'allocate'" class="silent-tab-body">
          <div class="form-label required">资源卡类型</div>
          <div class="card-type-row">
            <div class="card-option" :class="{ active: silentAllocForm.card_type === 1, blue: true }" @click="silentAllocForm.card_type = 1">
              <div class="card-icon"><el-icon><Tickets /></el-icon></div>
              <div class="card-name">初始资源卡</div>
              <div class="card-price">¥600/张</div>
            </div>
            <div class="card-option" :class="{ active: silentAllocForm.card_type === 2, orange: true }" @click="silentAllocForm.card_type = 2">
              <div class="card-icon"><el-icon><Star /></el-icon></div>
              <div class="card-name">补充资源卡</div>
              <div class="card-price">¥900/张</div>
            </div>
          </div>

          <div class="form-label required">分配对象</div>
          <el-select v-model="silentAllocForm.leader_id" placeholder="点击选择" class="full-width" filterable clearable>
            <el-option v-for="l in allLeaders" :key="l.leader_id" :label="l.leader_name" :value="l.leader_id" />
          </el-select>

          <div class="form-label required">发放张数</div>
          <el-input-number v-model="silentAllocForm.amount" :min="1" :max="999" controls-position="right" class="full-width" />
          <div class="quick-row">
            <el-button size="small" plain @click="silentAllocForm.amount = Math.min((silentAllocForm.amount || 0) + 5, 999)">+5</el-button>
            <el-button size="small" plain @click="silentAllocForm.amount = Math.min((silentAllocForm.amount || 0) + 10, 999)">+10</el-button>
          </div>

          <el-button type="warning" :loading="silentAllocLoading" class="submit-btn" @click="submitSilentAllocate">确认分发</el-button>
        </div>

        <div v-show="silentTab === 'deduct'" class="silent-tab-body">
          <div class="form-label required">资源卡类型</div>
          <div class="card-type-row">
            <div class="card-option" :class="{ active: silentDeductForm.card_type === 1, blue: true }" @click="silentDeductForm.card_type = 1">
              <div class="card-icon"><el-icon><Tickets /></el-icon></div>
              <div class="card-name">初始资源卡</div>
              <div class="card-price">¥600/张</div>
            </div>
            <div class="card-option" :class="{ active: silentDeductForm.card_type === 2, orange: true }" @click="silentDeductForm.card_type = 2">
              <div class="card-icon"><el-icon><Star /></el-icon></div>
              <div class="card-name">补充资源卡</div>
              <div class="card-price">¥900/张</div>
            </div>
          </div>

          <div class="form-label required">选择负责人</div>
          <el-select v-model="silentDeductForm.leader_id" placeholder="点击选择" class="full-width" filterable clearable @change="onSilentDeductLeaderChange">
            <el-option v-for="l in allLeaders" :key="l.leader_id" :label="l.leader_name" :value="l.leader_id" />
          </el-select>

          <div v-if="silentDeductForm.leader_id && silentDeductForm.leader_name" class="deduct-info" style="margin-top:12px">
            <div class="deduct-avatar">{{ silentDeductForm.leader_name.slice(0, 1) }}</div>
            <div class="deduct-meta">
              <div class="deduct-name">{{ silentDeductForm.leader_name }}</div>
              <div class="deduct-balance">
                <span class="mini-tag tag-init">初始 {{ silentDeductForm.initial_balance }}</span>
                <span class="mini-tag tag-supp">补充 {{ silentDeductForm.supplement_balance }}</span>
              </div>
            </div>
          </div>

          <div class="form-label required">扣卡数量</div>
          <el-input-number v-model="silentDeductForm.amount" :min="1" :max="999" controls-position="right" class="full-width" />

          <el-button type="danger" :loading="silentDeductLoading" class="submit-btn" @click="submitSilentDeduct">确认罚扣</el-button>
        </div>
      </div>
    </el-dialog>

    <el-drawer v-model="historyShow" :title="historyLeader ? `${historyLeader.leader_name} 资源卡流水` : '资源卡流水'" size="560px" destroy-on-close>
      <div v-loading="historyLoading" class="flow-container">
        <div v-if="deptStats.length" class="stats-card">
          <div class="stats-title">各部门消耗统计</div>
          <div v-for="(d, idx) in deptStats" :key="idx" class="stats-row">
            <div class="stats-dept">{{ d.dept_name || '管理员' }}</div>
            <div class="stats-right">
              <div class="stats-total"><span class="stats-count">{{ d.consume_count || 0 }}</span><span class="stats-unit">张</span></div>
              <div class="stats-break">
                <span class="mini-tag tag-consumed-init">初始 <b>{{ d.initial_consumed || 0 }}</b></span>
                <span class="mini-tag tag-consumed-supp">补充 <b>{{ d.supplement_consumed || 0 }}</b></span>
              </div>
            </div>
          </div>
        </div>

        <div v-if="!groupedRecords.length && !historyLoading" class="empty-text">暂无记录</div>

        <template v-for="(group, gIdx) in groupedRecords" :key="gIdx">
          <div class="date-header">{{ group.date }}</div>
          <div v-for="(row, rIdx) in group.items" :key="rIdx" class="flow-row">
            <div class="flow-avatar" :class="avatarClass(row)">{{ (row.dept_name || '管理员').slice(0, 1) }}</div>
            <div class="flow-body">
              <div class="flow-dept-line">
                <span class="flow-dept">{{ row.dept_name || '管理员' }}</span>
                <span v-if="row.card_source" class="card-source-tag" :class="row.card_source === 1 ? 'init' : 'supp'">{{ row.card_source === 1 ? '初始卡' : '补充卡' }}</span>
              </div>
              <div class="flow-desc">{{ row.remark || '-' }}</div>
            </div>
            <div class="flow-amount" :class="row.change_amount > 0 ? 'pos' : 'neg'">{{ row.change_amount > 0 ? '+' : '' }}{{ row.change_amount }}</div>
            <div class="flow-time">{{ formatTimeShort(row.create_time) }}</div>
          </div>
        </template>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { getLeaderBalances, getLeaderDeptStats, getRecords, allocateToLeader, manualDeduct, silentAllocate, silentDeduct } from '@/api/resource-card'
import { ElMessage } from 'element-plus'
import { Tickets, Star } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const leaders = ref<any[]>([])
const allLeaders = ref<any[]>([])
const searchName = ref('')
const dateRange = ref<any>(null)

onMounted(() => {
  fetchData()
})

const filteredLeaders = computed(() => {
  if (!searchName.value) return leaders.value
  return leaders.value.filter((l: any) => l.leader_name?.toLowerCase().includes(searchName.value.toLowerCase()))
})

const allocateShow = ref(false)
const allocateLoading = ref(false)
const allocateForm = ref({ card_type: 1, leader_id: '', amount: 1, remark: '' })
const cardPriceMap: Record<number, number> = { 1: 600, 2: 900 }

const deductShow = ref(false)
const deductLoading = ref(false)
const deductForm = ref({ leader_id: '', leader_name: '', balance: 0, initial_balance: 0, supplement_balance: 0, amount: 1, remark: '' })

const historyShow = ref(false)
const historyLoading = ref(false)
const historyLeader = ref<any>(null)
const historyRecords = ref<any[]>([])
const deptStats = ref<any[]>([])

const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const formatMoney = (n: number) => {
  return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })
}

const formatTimeShort = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.substring(11, 16)
}

const formatDate = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.substring(0, 10)
}

const groupedRecords = computed(() => {
  const groups: Record<string, { date: string; items: any[] }> = {}
  for (const r of historyRecords.value) {
    const date = formatDate(r.create_time)
    if (!groups[date]) groups[date] = { date, items: [] }
    groups[date].items.push(r)
  }
  return Object.values(groups)
})

const avatarClass = (row: any) => {
  if (row.change_amount < 0) return 'red'
  return row.card_source === 2 ? 'blue' : 'green'
}

const fetchData = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { limit: 9999, with_pool_only: true }
    if (dateRange.value) {
      params.start_time = dateRange.value[0]
      params.end_time = dateRange.value[1] + ' 23:59:59'
    }
    const [res, allRes] = await Promise.all([
      getLeaderBalances(params),
      getLeaderBalances({ limit: 9999, with_pool_only: false }),
    ])
    leaders.value = res.data || []
    allLeaders.value = allRes.data || []
  } finally {
    loading.value = false
  }
}

const showAllocateForm = () => {
  allocateForm.value = { card_type: 1, leader_id: '', amount: 1, remark: '' }
  allocateShow.value = true
}

const submitAllocate = async () => {
  if (!allocateForm.value.leader_id) {
    ElMessage.warning('请选择分配对象')
    return
  }
  if (!allocateForm.value.amount || allocateForm.value.amount < 1) {
    ElMessage.warning('请输入有效的发放张数')
    return
  }
  allocateLoading.value = true
  try {
    const leader = allLeaders.value.find(l => l.leader_id === allocateForm.value.leader_id)
    const payload = {
      leader_id: allocateForm.value.leader_id,
      leader_name: leader?.leader_name || '',
      amount: allocateForm.value.amount,
      card_source: allocateForm.value.card_type,
      unit_price: cardPriceMap[allocateForm.value.card_type] || 0,
      remark: allocateForm.value.remark,
    }
    const res = await allocateToLeader(payload)
    if (res.code === 0) {
      ElMessage.success('发放成功')
      allocateShow.value = false
      fetchData()
    } else {
      ElMessage.error(res.msg || '发放失败')
    }
  } finally {
    allocateLoading.value = false
  }
}

const openDeduct = (row: any) => {
  deductForm.value = { leader_id: row.leader_id, leader_name: row.leader_name, balance: row.balance || 0, initial_balance: row.initial_balance || 0, supplement_balance: row.supplement_balance || 0, amount: 1, remark: '' }
  deductShow.value = true
}

const submitDeduct = async () => {
  if (!deductForm.value.remark) {
    ElMessage.warning('请填写扣卡原因')
    return
  }
  deductLoading.value = true
  try {
    const res = await manualDeduct(deductForm.value)
    if (res.code === 0) {
      ElMessage.success('罚扣成功')
      deductShow.value = false
      fetchData()
    } else {
      ElMessage.error(res.msg || '罚扣失败')
    }
  } finally {
    deductLoading.value = false
  }
}

const viewHistory = async (row: any) => {
  historyLeader.value = row
  historyShow.value = true
  historyLoading.value = true
  deptStats.value = []
  try {
    const params: Record<string, any> = { leader_name: row.leader_name, limit: 50 }
    const statsParams: Record<string, any> = { leader_name: row.leader_name }
    if (dateRange.value) {
      params.create_time_start = dateRange.value[0]
      params.create_time_end = dateRange.value[1] + ' 23:59:59'
      statsParams.start_time = dateRange.value[0]
      statsParams.end_time = dateRange.value[1] + ' 23:59:59'
    }
    const [recRes, statsRes] = await Promise.all([getRecords(params), getLeaderDeptStats(statsParams)])
    historyRecords.value = recRes.data || []
    deptStats.value = statsRes.data || []
  } finally {
    historyLoading.value = false
  }
}

const filterData = fetchData

const silentShow = ref(false)
const silentTab = ref<'allocate' | 'deduct'>('allocate')
const silentAllocForm = ref({ card_type: 1, leader_id: '', amount: 1 })
const silentAllocLoading = ref(false)
const silentDeductForm = ref({ card_type: 1, leader_id: '', leader_name: '', balance: 0, initial_balance: 0, supplement_balance: 0, amount: 1 })
const silentDeductLoading = ref(false)

const showSilentOps = () => {
  silentTab.value = 'allocate'
  silentAllocForm.value = { card_type: 1, leader_id: '', amount: 1 }
  silentDeductForm.value = { card_type: 1, leader_id: '', leader_name: '', balance: 0, initial_balance: 0, supplement_balance: 0, amount: 1 }
  silentShow.value = true
}

const submitSilentAllocate = async () => {
  if (!silentAllocForm.value.leader_id) {
    ElMessage.warning('请选择分配对象')
    return
  }
  if (!silentAllocForm.value.amount || silentAllocForm.value.amount < 1) {
    ElMessage.warning('请输入有效的发放张数')
    return
  }
  silentAllocLoading.value = true
  try {
    const leader = allLeaders.value.find(l => l.leader_id === silentAllocForm.value.leader_id)
    const payload = {
      leader_id: silentAllocForm.value.leader_id,
      leader_name: leader?.leader_name || '',
      amount: silentAllocForm.value.amount,
      card_source: silentAllocForm.value.card_type,
      unit_price: cardPriceMap[silentAllocForm.value.card_type] || 0,
    }
    const res = await silentAllocate(payload)
    if (res.code === 0) {
      ElMessage.success('发卡成功')
      silentShow.value = false
      fetchData()
    } else {
      ElMessage.error(res.msg || '操作失败')
    }
  } finally {
    silentAllocLoading.value = false
  }
}

const onSilentDeductLeaderChange = (val: string) => {
  const leader = allLeaders.value.find(l => l.leader_id === val)
  if (leader) {
    silentDeductForm.value.leader_name = leader.leader_name || ''
    silentDeductForm.value.balance = leader.balance || 0
    silentDeductForm.value.initial_balance = leader.initial_balance || 0
    silentDeductForm.value.supplement_balance = leader.supplement_balance || 0
  }
}

const submitSilentDeduct = async () => {
  if (!silentDeductForm.value.leader_id) {
    ElMessage.warning('请选择负责人')
    return
  }
  if (!silentDeductForm.value.amount || silentDeductForm.value.amount < 1) {
    ElMessage.warning('请输入有效的扣卡数量')
    return
  }
  silentDeductLoading.value = true
  try {
    const payload = {
      leader_id: silentDeductForm.value.leader_id,
      leader_name: silentDeductForm.value.leader_name,
      amount: silentDeductForm.value.amount,
      card_source: silentDeductForm.value.card_type,
    }
    const res = await silentDeduct(payload)
    if (res.code === 0) {
      ElMessage.success('扣卡成功')
      silentShow.value = false
      fetchData()
    } else {
      ElMessage.error(res.msg || '操作失败')
    }
  } finally {
    silentDeductLoading.value = false
  }
}
</script>

<style scoped>
.page-container { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px; }
.search-card { background: linear-gradient(135deg, #fff8f9 0%, #ffffff 100%); padding: 16px 20px; border-radius: 8px; margin-bottom: 2px; }
.table-card { background: linear-gradient(135deg, #fff8f9 0%, #ffffff 100%); padding: 16px 20px; border-radius: 8px; --el-table-current-row-bg-color: transparent; }
.table-card :deep(.el-table__header-wrapper th) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%); color: #6a1b4d; font-weight: 600; }
.table-card :deep(.el-table__body tr:hover td) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important; }
.table-card :deep(.el-table__body tr.current-row > td) { background: linear-gradient(135deg, #fdf2f5 0%, #fff8f9 100%) !important; }
.text-primary { color: var(--qy-primary); }
.font-bold { font-weight: 700; }
:deep(.el-dialog) { border-radius: 8px; }
:deep(.el-dialog__body) { padding: 20px 24px; }
:deep(.el-drawer) { border-radius: 8px 0 0 8px; }

.alloc-form { display: flex; flex-direction: column; }
.full-width { width: 100%; }
.form-label { font-size: 13px; color: #475569; margin: 14px 0 8px; font-weight: 500; }
.form-label:first-child { margin-top: 0; }
.form-label.required::before { content: '* '; color: #ef4444; }

.card-type-row { display: flex; gap: 12px; }
.card-option { flex: 1; padding: 16px 12px; border: 1.5px solid #e2e8f0; border-radius: 8px; cursor: pointer; text-align: center; transition: all .2s ease; background: #fff; }
.card-option:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,.08); }
.card-option.blue.active { border-color: #3b82f6; background: #eff6ff; box-shadow: 0 4px 12px rgba(59,130,246,.15); }
.card-option.orange.active { border-color: #f59e0b; background: #fffbeb; box-shadow: 0 4px 12px rgba(245,158,11,.15); }
.card-icon { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 8px; margin-bottom: 8px; }
.card-option.blue .card-icon { background: #dbeafe; color: #3b82f6; }
.card-option.orange .card-icon { background: #fed7aa; color: #f59e0b; }
.card-icon .el-icon { font-size: 20px; }
.card-name { font-size: 14px; font-weight: 600; color: #1e293b; margin-bottom: 4px; }
.card-price { font-size: 12px; color: #64748b; }
.card-option.blue.active .card-price { color: #2563eb; font-weight: 600; }
.card-option.orange.active .card-price { color: #d97706; font-weight: 600; }

.quick-row { display: flex; gap: 8px; margin-top: 8px; }
.quick-row .el-button { flex: 1; }

.submit-btn { width: 100%; margin-top: 22px; height: 40px; font-size: 14px; font-weight: 500; }

.flow-container { padding: 4px 4px 24px; }
.stats-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; }
.stats-title { font-size: 13px; color: #64748b; font-weight: 500; margin-bottom: 10px; }
.stats-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px dashed #e2e8f0; }
.stats-row:last-child { border-bottom: none; }
.stats-dept { font-size: 14px; color: #1e293b; font-weight: 500; }
.stats-right { text-align: right; }
.stats-total { display: flex; align-items: baseline; gap: 2px; justify-content: flex-end; }
.stats-count { font-size: 18px; color: #2563eb; font-weight: 700; line-height: 1.2; }
.stats-unit { font-size: 12px; color: #2563eb; }
.stats-break { display: flex; gap: 4px; justify-content: flex-end; margin-top: 6px; }
.stats-break .mini-tag { font-weight: 400; }
.stats-break .mini-tag b { font-weight: 700; }

.date-header { font-size: 13px; color: #94a3b8; margin: 16px 0 10px; padding-left: 48px; }
.date-header:first-of-type { margin-top: 4px; }

.flow-row { display: flex; align-items: center; padding: 12px 0; gap: 12px; }
.flow-avatar { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600; color: #fff; flex-shrink: 0; }
.flow-avatar.green { background: #10b981; }
.flow-avatar.blue { background: #3b82f6; }
.flow-avatar.red { background: #f59e0b; }
.flow-body { flex: 1; min-width: 0; }
.flow-dept-line { display: flex; align-items: center; gap: 6px; margin-bottom: 2px; }
.flow-dept { font-size: 14px; color: #1e293b; font-weight: 500; }
.card-source-tag { font-size: 10px; padding: 1px 6px; border-radius: 3px; font-weight: 500; }
.card-source-tag.init { background: #dcfce7; color: #16a34a; }
.card-source-tag.supp { background: #ffedd5; color: #ea580c; }
.flow-desc { font-size: 12px; color: #64748b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.flow-amount { font-size: 16px; font-weight: 700; line-height: 1.2; min-width: 50px; text-align: right; flex-shrink: 0; }
.flow-amount.pos { color: #10b981; }
.flow-amount.neg { color: #ef4444; }
.flow-time { font-size: 11px; color: #94a3b8; min-width: 42px; text-align: right; flex-shrink: 0; }
.empty-text { text-align: center; color: #cbd5e1; padding: 40px 0; font-size: 13px; }

.leader-cell { display: flex; align-items: center; gap: 8px; justify-content: center; }
.leader-avatar { width: 28px; height: 28px; border-radius: 50%; background: #6366f1; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }
.leader-name { font-size: 13px; color: #1e293b; font-weight: 500; }

.tag-stack { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.tag-row { display: flex; gap: 4px; }
.mini-tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; line-height: 1.5; }
.tag-init { background: #dcfce7; color: #16a34a; border: 1px solid #bbf7d0; }
.tag-supp { background: #fed7aa; color: #c2410c; border: 1px solid #fdba74; }
.tag-consumed-init { background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0; }
.tag-consumed-supp { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
.tag-total { font-size: 12px; color: #64748b; }

.amount-red { color: #ef4444; font-weight: 700; font-size: 14px; }

.deduct-form { display: flex; flex-direction: column; }
.deduct-info { display: flex; align-items: center; gap: 12px; padding: 16px; background: #fef2f2; border: 1px solid #fee2e2; border-radius: 8px; margin-bottom: 6px; }
.deduct-avatar { width: 40px; height: 40px; border-radius: 8px; background: #ef4444; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; flex-shrink: 0; }
.deduct-meta { flex: 1; }
.deduct-name { font-size: 15px; color: #1e293b; font-weight: 600; margin-bottom: 2px; }
.deduct-balance { display: flex; gap: 6px; margin-top: 4px; }

.silent-tabs { display: flex; flex-direction: column; }
.silent-tab-header { display: flex; border-bottom: 1px solid #e2e8f0; margin-bottom: 4px; }
.silent-tab-item { flex: 1; text-align: center; padding: 10px 0; cursor: pointer; font-size: 14px; color: #94a3b8; font-weight: 500; transition: all .2s; border-bottom: 2px solid transparent; }
.silent-tab-item.active { color: #f59e0b; border-bottom-color: #f59e0b; }
.silent-tab-body { padding: 4px 0; }
</style>
