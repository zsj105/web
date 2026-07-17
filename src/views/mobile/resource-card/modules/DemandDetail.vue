<template>
  <div class="detail-wrapper">
    <!-- 头部信息卡片 -->
    <div class="info-card header-card">
      <div class="header-top">
        <div class="batch-info">
          <span class="batch-no">{{ row.sp_no || row.batch_no }}</span>
          <el-tag :type="statusType(row.status)" size="small" effect="dark">
            {{ statusText(row.status) }}
          </el-tag>
        </div>
        <span class="batch-round">第{{ row.max_round || 1 }}批</span>
      </div>
      
      <h2 class="position-title">{{ row.position_name }}</h2>
      
      <div class="demand-user">
        <el-icon><User /></el-icon>
        <span>{{ row.demand_user_name }}</span>
      </div>
    </div>

    <!-- 岗位详情卡片 -->
    <div class="info-card" v-if="row.job_detail">
      <div class="card-title">
        <el-icon><Document /></el-icon>
        <span>岗位详情</span>
      </div>
      <div class="card-content">
        <p class="detail-text">{{ row.job_detail }}</p>
      </div>
    </div>

    <!-- 关键信息卡片 -->
    <div class="info-card">
      <div class="card-title">
        <el-icon><InfoFilled /></el-icon>
        <span>基本信息</span>
      </div>
      <div class="info-grid">
        <div class="info-item">
          <span class="label">紧急程度</span>
          <span class="value" :class="urgencyClass(row.urgency_level)">
            {{ urgencyText(row.urgency_level) }}
          </span>
        </div>
        <div class="info-item" v-if="row.status === 0">
          <span class="label">待扣资源卡</span>
          <span class="value highlight">{{ row.card_consumed || 0 }} 张</span>
        </div>
      </div>
      <div class="consume-detail" v-if="row.status >= 1">
        <div class="consume-row">
          <span class="consume-label">资源卡消耗</span>
          <div class="consume-tags">
            <span class="tag tag-init">初始卡 {{ row.initial_consumed ?? 0 }} 张</span>
            <span class="tag tag-supp">补充卡 {{ row.supplement_consumed ?? 0 }} 张</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 时间信息卡片 -->
    <div class="info-card">
      <div class="card-title">
        <el-icon><Clock /></el-icon>
        <span>时间安排</span>
      </div>
      <div class="time-list">
        <div class="time-item">
          <span class="time-label">提交时间</span>
          <span class="time-value">{{ formatTime(row.submit_time) }}</span>
        </div>
        <div class="time-item" v-if="row.approve_time">
          <span class="time-label">审批通过</span>
          <span class="time-value">{{ formatTime(row.approve_time) }}</span>
        </div>
        <div class="time-item" v-if="row.deadline_time">
          <span class="time-label">截止时间</span>
          <span class="time-value" :class="deadlineClass(row)">
            {{ formatTime(row.deadline_time) }}
            <span class="countdown" v-if="row.status < 10 && row.status >= 0">
              ({{ getCountdown(row) }})
            </span>
          </span>
        </div>
      </div>
    </div>

    <!-- 候选人列表卡片 -->
    <div class="info-card" v-if="row.candidates && row.candidates.length > 0">
      <div class="card-title">
        <el-icon><UserFilled /></el-icon>
        <span>候选人列表</span>
        <span class="candidate-count">({{ row.candidates.filter(c => c.status >= 0).length }} 人)</span>
      </div>
      <div class="candidate-list">
        <div 
          v-for="c in row.candidates.filter(c => c.status >= 0)" 
          :key="c.id"
          class="candidate-item"
        >
          <div class="candidate-header">
            <span class="candidate-name">{{ c.candidate_name }}</span>
            <div class="progress-steps">
              <span 
                v-for="step in 3" 
                :key="step"
                class="step-dot"
                :class="{ active: c.status >= step, passed: c.status >= 3 }"
              ></span>
            </div>
          </div>
          <div class="step-labels">
            <span class="step-label" :class="{ active: c.status >= 1 }">简历</span>
            <span class="step-label" :class="{ active: c.status >= 2 }">约面</span>
            <span class="step-label" :class="{ active: c.status >= 3 }">通过</span>
          </div>
          <div class="candidate-actions" v-if="isHR && (c.status < 3 || c.status === 3)">
            <el-button type="primary" link size="small" @click="handleFollowUp(c)">跟进</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 空候选人提示 -->
    <div class="empty-tip" v-else>
      <el-empty description="暂无候选人" :image-size="80" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { User, Document, InfoFilled, Clock, Tickets, UserFilled } from '@element-plus/icons-vue'

const props = defineProps({
  row: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['follow-up'])

const isHR = computed(() => {
  return localStorage.getItem('rc_role') === 'operator'
})

const handleFollowUp = (candidate) => {
  emit('follow-up', candidate)
}

const statusType = (s) => {
  if (s < 0) return 'danger'
  if (s === 0) return 'info'
  if (s === 10) return 'success'
  return 'primary'
}

const statusText = (s) => {
  const map = { 0: '审批中', 1: '招聘中', 10: '已入职', '-1': '已撤回', '-2': '已驳回' }
  return map[s] || '招聘中'
}

const urgencyClass = (level) => {
  const map = { 1: 'low', 2: 'medium', 3: 'high', 4: 'urgent' }
  return map[level] || 'medium'
}

const urgencyText = (level) => {
  const map = { 1: '普通', 2: '一般', 3: '紧急', 4: '非常紧急' }
  return map[level] || '一般'
}

const formatTime = (d) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

const deadlineClass = (row) => {
  if (!row.deadline_time) return ''
  const now = new Date()
  const deadline = new Date(row.deadline_time)
  const diff = deadline.getTime() - now.getTime()
  if (diff <= 0) return 'expired'
  if (diff < 1000 * 60 * 60 * 24 * 3) return 'soon'
  return ''
}

const getCountdown = (row) => {
  if (!row.deadline_time) return ''
  const now = new Date()
  const deadline = new Date(row.deadline_time)
  const diff = deadline.getTime() - now.getTime()
  if (diff <= 0) return '已截止'
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  if (days > 0) return `${days}天${hours}小时`
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  return `${hours}小时${mins}分`
}
</script>

<style scoped>
.detail-wrapper {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  border: 1px solid #e2e8f0;
}

.header-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.batch-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.batch-no {
  font-family: 'SF Mono', Monaco, monospace;
  font-weight: 700;
  font-size: 14px;
}

.batch-round {
  font-size: 12px;
  opacity: 0.9;
  background: rgba(255, 255, 255, 0.2);
  padding: 2px 8px;
  border-radius: 12px;
}

.position-title {
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 8px 0;
}

.demand-user {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  opacity: 0.95;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 14px;
  color: #334155;
  margin-bottom: 12px;
}

.card-title .el-icon {
  color: #6366f1;
}

.candidate-count {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
}

.detail-text {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #475569;
  white-space: pre-wrap;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item .label {
  font-size: 11px;
  color: #94a3b8;
  text-transform: uppercase;
  font-weight: 600;
}

.info-item .value {
  font-size: 15px;
  font-weight: 600;
  color: #1e293b;
}

.info-item .value.highlight {
  color: #f59e0b;
  font-weight: 700;
}

.consume-detail {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #e2e8f0;
}

.consume-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.consume-label {
  font-size: 13px;
  color: #64748b;
  font-weight: 600;
}

.consume-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.consume-tags .tag {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
}

.consume-tags .tag-init {
  background: #ecfdf5;
  color: #059669;
}

.consume-tags .tag-supp {
  background: #fffbeb;
  color: #d97706;
}

.info-item .value.low { color: #22c55e; }
.info-item .value.medium { color: #6366f1; }
.info-item .value.high { color: #f59e0b; }
.info-item .value.urgent { color: #ef4444; }

.time-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.time-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.time-label {
  font-size: 12px;
  color: #64748b;
}

.time-value {
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}

.time-value.soon { color: #f59e0b; }
.time-value.expired { color: #ef4444; }

.countdown {
  font-size: 11px;
  margin-left: 4px;
  opacity: 0.8;
}

.consume-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.consume-item {
  padding: 12px;
  border-radius: 10px;
  text-align: center;
}

.consume-item.initial {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
}

.consume-item.supplement {
  background: #fffbeb;
  border: 1px solid #fed7aa;
}

.consume-label {
  display: block;
  font-size: 11px;
  color: #64748b;
  margin-bottom: 4px;
}

.consume-value {
  display: block;
  font-size: 18px;
  font-weight: 700;
}

.consume-item.initial .consume-value { color: #059669; }
.consume-item.supplement .consume-value { color: #d97706; }

.candidate-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.candidate-item {
  background: #f8fafc;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.candidate-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.candidate-name {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}

.progress-steps {
  display: flex;
  justify-content: space-between;
  gap: 0;
  width: 140px;
  padding: 0 8px;
}

.step-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #e2e8f0;
  transition: all 0.3s ease;
  flex: 0 0 12px;
}

.step-dot.active {
  background: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
}

.step-dot.passed {
  background: #22c55e;
  box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.2);
}

.step-labels {
  display: flex;
  justify-content: space-between;
  gap: 0;
  width: 140px;
  padding: 0 8px;
  margin-left: auto;
}

.step-label {
  flex: 1;
  text-align: center;
  font-size: 10px;
  color: #cbd5e1;
  font-weight: 500;
}

.step-label.active {
  color: #64748b;
  font-weight: 600;
}

.candidate-actions {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
}

.empty-tip {
  padding: 20px 0;
}

@media (max-width: 768px) {
  .detail-wrapper {
    padding: 12px;
  }
  
  .info-card {
    padding: 14px;
    border-radius: 10px;
  }
}
</style>
