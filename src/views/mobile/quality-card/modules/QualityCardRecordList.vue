<template>
  <div class="record-list-comp" v-loading="loading">
    <div v-for="(group, date) in groupedRecords" :key="date" class="date-group">
      <div class="group-title">{{ date }}</div>
      <div v-for="item in group" :key="item.id" class="record-item">
        <div class="item-left">
          <div class="type-icon" :class="getTypeClass(item.change_type)">
            {{ getTypeText(item.change_type) }}
          </div>
          <div class="info">
            <div class="remark">{{ getCardSourceText(item) }}{{ item.remark || '系统自动记录' }}</div>
            <div class="sub-info" v-if="item.sp_no">审批单号: {{ item.sp_no }}</div>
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
import { getRecordList } from '@/api/quality-card'

const props = defineProps({
  userType: { type: Number, default: null },
  userId: { type: String, default: null }
})

const loading = ref(false)
const records = ref([])

const fetchRecords = async () => {
  if (!props.userType || !props.userId) return
  
  loading.value = true
  try {
    const res = await getRecordList({
      userType: props.userType,
      userId: props.userId,
      page: 1,
      size: 9999
    })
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
  const map = { 
    1: 'bg-green', 
    2: 'bg-blue', 
    3: 'bg-orange', 
    4: 'bg-red',
    5: 'bg-purple'
  }
  return map[t] || 'bg-gray'
}

const getTypeText = (t) => {
  const map = { 1: '发', 2: '扣', 3: '退', 4: '罚', 5: '提' }
  return map[t] || '变'
}

const getCardSourceText = (item) => {
  if (item.change_type === 1 && item.card_source) {
    const map = { 1: '[初始] ', 2: '[补充] ' }
    return map[item.card_source] || ''
  }
  return ''
}

const formatTime = (d) => d ? d.split('T')[1]?.substring(0, 5) : ''

watch(() => [props.userType, props.userId], fetchRecords, { immediate: true })
</script>

<style scoped>
.record-list-comp { padding: 4px; }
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

.item-left { display: flex; align-items: center; gap: 10px; max-width: 70%; }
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
  flex-shrink: 0;
}
.bg-green { background: #22c55e; }
.bg-blue { background: #3b82f6; }
.bg-orange { background: #f59e0b; }
.bg-red { background: #ef4444; }
.bg-purple { background: #a855f7; }
.bg-gray { background: #94a3b8; }

.info { display: flex; flex-direction: column; overflow: hidden; }
.remark { font-size: 12px; color: #1e293b; word-break: break-all; line-height: 1.3; }
.sub-info { font-size: 10px; color: #94a3b8; margin-top: 2px; }

.item-right { text-align: right; flex-shrink: 0; }
.amount { font-size: 15px; font-weight: 800; }
.amount.plus { color: #22c55e; }
.amount.minus { color: #1e293b; }
.time { font-size: 9px; color: #cbd5e1; }
</style>
