<template>
  <div class="record-list-comp" v-loading="loading">
    <!-- 部门筛选栏 -->
    <div class="filter-bar" v-if="!leaderName">
      <el-input 
        v-model="filterDeptName" 
        placeholder="按部门筛选..." 
        clearable 
        @clear="fetchRecords"
        @keyup.enter="fetchRecords"
        style="width: 180px;"
      />
    </div>
    
    <div v-for="(group, date) in groupedRecords" :key="date" class="date-group">
      <div class="group-title">{{ date }}</div>
      <div v-for="item in group" :key="item.id" class="record-item">
        <div class="item-left">
          <div class="type-icon" :class="getTypeClass(item.change_type)">
            {{ getTypeText(item.change_type) }}
          </div>
          <div class="info">
            <div class="dept-name" v-if="item.dept_name">{{ item.dept_name }}</div>
            <div class="remark">{{ getCardSourceText(item) }}{{ item.remark || '系统自动记录' }}</div>
          </div>
        </div>
        <div class="item-right">
          <div class="amount" :class="item.change_amount > 0 ? 'plus' : 'minus'">
            {{ item.change_amount > 0 ? '+' : '' }}{{ item.change_amount }}
          </div>
          <div class="time">{{ formatTime(item.create_time) }}</div>
        </div>
      </div>
    </div>
    <el-empty v-if="!loading && records.length === 0" description="暂无变动明细" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { getRecords } from '@/api/resource-card'

const props = defineProps({
  deptId: { type: [String, Number], default: '' },
  leaderId: { type: [String, Number], default: '' },
  leaderName: { type: String, default: '' },
  startTime: { type: String, default: '' },
  endTime: { type: String, default: '' }
})

const loading = ref(false)
const records = ref([])
const filterDeptName = ref('')

const fetchRecords = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = { limit: 9999 }
    if (props.leaderName) {
      params.leader_name = props.leaderName
    }
    if (filterDeptName.value) {
      params.dept_name = filterDeptName.value
    }
    if (props.startTime) {
      params.create_time_start = props.startTime
    }
    if (props.endTime) {
      params.create_time_end = `${props.endTime} 23:59:59`
    }
    const res = await getRecords(params)
    records.value = res.data || []
  } finally {
    loading.value = false
  }
}

const groupedRecords = computed(() => {
  const groups = {}
  records.value.forEach(r => {
    const date = r.create_time?.split('T')[0] || ''
    if (!groups[date]) groups[date] = []
    groups[date].push(r)
  })
  return groups
})

const getTypeClass = (t) => {
  const map = { 1: 'bg-green', 2: 'bg-blue', 3: 'bg-orange', 4: 'bg-red' }
  return map[t] || 'bg-gray'
}

const getTypeText = (t) => {
  const map = { 1: '发', 2: '耗', 3: '罚', 4: '退' }
  return map[t] || '变'
}

const getCardSourceText = (item) => {
  if (item.change_type === 1 && item.card_source) {
    const map = { 1: '[初始卡] ', 2: '[补充卡] ' }
    return map[item.card_source] || ''
  }
  return ''
}

const formatTime = (d) => d ? d.split('T')[1].substring(0, 5) : ''

watch(() => [props.deptId, props.leaderId, props.leaderName, props.startTime, props.endTime], fetchRecords)
onMounted(fetchRecords)
</script>

<style scoped>
.record-list-comp { padding: 4px; }

.filter-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  padding: 8px;
  background: #f8fafc;
  border-radius: 8px;
}

.date-group { margin-bottom: 20px; }
.group-title { font-size: 11px; font-weight: 700; color: #94a3b8; margin-bottom: 10px; }

.record-item {
  background: #f8fafc;
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.item-left { display: flex; align-items: center; gap: 10px; }
.type-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 800;
  color: white;
}
.bg-green { background: #22c55e; }
.bg-blue { background: #3b82f6; }
.bg-orange { background: #f59e0b; }
.bg-red { background: #ef4444; }
.bg-gray { background: #94a3b8; }

.info { display: flex; flex-direction: column; }
.dept-name { font-size: 11px; font-weight: 600; color: #3b82f6; margin-bottom: 2px; }
.remark { font-size: 10px; color: #94a3b8; word-break: break-all; line-height: 1.3; }

.item-right { text-align: right; }
.amount { font-size: 15px; font-weight: 800; }
.amount.plus { color: #22c55e; }
.amount.minus { color: #1e293b; }
.time { font-size: 9px; color: #cbd5e1; }
</style>
