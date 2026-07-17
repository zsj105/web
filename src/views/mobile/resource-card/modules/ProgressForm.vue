<template>
  <div class="progress-form">
    <el-form :model="form" ref="formRef" label-position="top" class="mobile-form">
      <div class="info-banner">
        <div class="pos">{{ row.position_name }}</div>
        <div class="batch">{{ row.batch_no }}</div>
        <div class="round">本次发送：第{{ nextRound }}轮</div>
      </div>

      <div class="candidates-box">
        <div class="candidates-header">
          <span>候选人列表</span>
          <el-button type="primary" link size="small" @click="addCandidate">+ 添加候选人</el-button>
        </div>
        <div v-for="(c, index) in candidates" :key="index" class="candidate-item">
          <el-input v-model="c.candidate_name" placeholder="候选人姓名" style="flex: 1" />
          <el-button type="danger" link @click="removeCandidate(index)" :disabled="candidates.length <= 1">删除</el-button>
        </div>
      </div>

      <el-form-item label="跟进备注">
        <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="填写本次跟进的补充说明" />
      </el-form-item>

      <div class="footer-actions">
        <el-button @click="$emit('cancel')">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleSubmit">发送简历</el-button>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { updateProgress } from '@/api/resource-card'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({
  row: { type: Object, required: true }
})
const emit = defineEmits(['success', 'cancel'])

const loading = ref(false)
const formRef = ref(null)
const candidates = ref([{ candidate_name: '' }])

const nextRound = computed(() => {
  return (props.row.max_round || 0) + 1
})

const form = ref({
  batch_no: props.row.batch_no,
  status: 2,
  remark: '',
  hr_resume_name: '',
  candidates: []
})

const addCandidate = () => {
  candidates.value.push({ candidate_name: '' })
}

const removeCandidate = (index) => {
  if (candidates.value.length > 1) {
    candidates.value.splice(index, 1)
  }
}

const handleSubmit = async () => {
  const validCandidates = candidates.value.filter(c => c.candidate_name)
  if (validCandidates.length === 0) {
    ElMessage.warning('请至少填写一个候选人姓名')
    return
  }

  loading.value = true
  try {
    form.value.hr_resume_name = validCandidates.map(c => c.candidate_name).join(',')
    form.value.candidates = validCandidates.map(c => ({
      candidate_name: c.candidate_name,
      round: nextRound.value
    }))

    const res = await updateProgress(form.value)
    if (res.code === 0) {
      if (res.penalty) {
        await ElMessageBox.alert(res.penalty, '业务扣罚提示', {
          type: 'warning',
          confirmButtonText: '我知道了',
          center: true
        })
      } else {
        ElMessage.success('简历发送成功')
      }
      emit('success')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.progress-form { padding: 4px 12px; }

.info-banner {
  background: #f8fafc;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 20px;
  border-left: 4px solid #3b82f6;
}
.info-banner .pos { font-weight: 800; color: #1e293b; }
.info-banner .batch { font-size: 12px; color: #64748b; margin-top: 2px; }
.info-banner .round { font-size: 12px; color: #3b82f6; margin-top: 4px; font-weight: 600; }

.candidates-box {
  background: #f0f9ff;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 16px;
}
.candidates-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
}
.candidate-item {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.footer-actions {
  margin-top: 32px;
  padding-bottom: 20px;
  display: flex;
  gap: 12px;
}
.footer-actions .el-button { flex: 1; height: 44px; border-radius: 12px; font-weight: bold; }

:deep(.el-form-item__label) {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 4px !important;
  line-height: 1.2 !important;
}
:deep(.el-input__wrapper) {
  box-shadow: 0 0 0 1px #e2e8f0 inset !important;
  border-radius: 8px;
}
</style>
