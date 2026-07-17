<template>
  <div class="followup-form">
    <!-- 顶部信息 Banner -->
    <div class="info-banner">
      <div class="pos">{{ row.position_name }}</div>
      <div class="batch">批次号：{{ row.batch_no }}</div>
      <div class="fail-stats">
        <span class="fail-item">简历不通过：<b>{{ row.resume_fail_count ?? 0 }}</b> 次</span>
        <span class="fail-divider">|</span>
        <span class="fail-item">面试不通过：<b>{{ row.interview_fail_count ?? 0 }}</b> 次</span>
      </div>
    </div>

    <!-- 候选人信息展示 -->
    <div class="candidate-card" v-if="candidate">
      <div class="candidate-label">当前候选人</div>
      <div class="candidate-main">
        <span class="candidate-name">{{ candidate.candidate_name }}</span>
        <span class="candidate-round">第 {{ candidate.round }} 轮</span>
      </div>
    </div>

    <el-form :model="form" ref="formRef" label-position="top" class="mobile-form">
      <!-- 状态选择 -->
      <el-form-item label="更新进度" prop="candidate_status">
        <el-radio-group v-model="form.candidate_status" :class="['status-group', availableOptions.length === 1 ? 'single-option' : '']">
          <el-radio-button 
            v-for="opt in availableOptions" 
            :key="opt.value" 
            :value="opt.value" 
            :class="['status-btn', opt.type]"
          >
            {{ opt.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>

      <!-- 当前状态 → 新状态描述 -->
      <div class="status-desc" v-if="form.candidate_status">
        <el-tag :type="statusType(form.candidate_status)" effect="dark" size="large">
          {{ statusText(form.candidate_status) }}
        </el-tag>
        <span class="arrow">↑ 将更新为此状态</span>
      </div>

      <!-- 备注 -->
      <el-form-item label="跟进备注">
        <el-input
          v-model="form.remark"
          type="textarea"
          :rows="3"
          placeholder="选填，补充说明本次跟进情况"
        />
      </el-form-item>

      <div class="footer-actions">
        <el-button @click="$emit('cancel')">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleSubmit" :disabled="!form.candidate_status">
          保存跟进
        </el-button>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { updateProgress } from '@/api/resource-card'
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps({
  row: { type: Object, required: true },
  candidate: { type: Object, required: true }
})
const emit = defineEmits(['success', 'cancel'])

const loading = ref(false)
const formRef = ref(null)

const form = ref({
  batch_no: props.row.batch_no,
  candidate_status: null,
  remark: '',
  hr_resume_name: props.row.hr_resume_name,
  dept_pass_resume_name: props.row.dept_pass_resume_name,
  interview_name: props.row.interview_name,
  interview_pass_name: props.row.interview_pass_name,
  trial_start_date: props.row.trial_start_date,
  trial_result: props.row.trial_result,
  probation_start_date: props.row.probation_start_date,
  probation_result: props.row.probation_result,
  regular_date: props.row.regular_date,
  salary_desc: props.row.salary_desc,
  candidate_id: props.candidate?.id ?? null,
  rejected_candidate_id: null,
  rejected_type: null
})

// 动态选项计算属性
// 注意：status 值对应 CandidateStatus 枚举：待审核=0, 简历通过=1, 邀约面试=2, 面试通过=3, 试岗=4, 试用期=5, 正式入职=6
// 负值：简历不通过=-1, 放弃=-2, 面试不通过=-3, 试岗未通过=-4, 试用期未通过=-5
const availableOptions = computed(() => {
  const s = props.candidate?.status ?? 0
  if (s === 0) {
    return [
      { label: '简历通过', value: 1, type: 'primary' },
      { label: '简历不通过', value: -1, type: 'danger' }
    ]
  }
  if (s === 1) {
    return [
      { label: '约面成功', value: 2, type: 'primary' },
      { label: '约面失败', value: -7, type: 'danger' }
    ]
  }
  if (s === 2) {
    return [
      { label: '面试通过 🎉', value: 3, type: 'success' },
      { label: '面试不通过', value: -3, type: 'danger' },
      { label: '放弃', value: -2, type: 'info' }
    ]
  }
  if (s === 3) {
    return [
      { label: '放弃入岗', value: -8, type: 'info' }
    ]
  }
  return []
})

const statusText = (s) => {
  const map = { 1: '简历通过', 2: '约面成功', 3: '面试通过', '-1': '简历不通过', '-2': '放弃', '-3': '面试不通过', '-7': '约面失败' }
  return map[s] || '-'
}

const statusType = (s) => {
  if (s === 3) return 'success'
  if (s < 0) return 'danger'
  return 'primary'
}

const handleSubmit = async () => {
  if (!form.value.candidate_status) {
    ElMessage.warning('请选择进度状态')
    return
  }

  const s = form.value.candidate_status
  const name = props.candidate?.candidate_name || ''

  if (s === 1) form.value.dept_pass_resume_name = name
  if (s === 2) form.value.interview_name = name
  if (s === 3) form.value.interview_pass_name = name

  if (s === -1 || s === -2 || s === -3 || s === -7) {
    form.value.rejected_candidate_id = props.candidate?.id ?? null
    form.value.rejected_type = s === -1 ? 'resume' : s === -2 ? 'giveup' : 'interview'
  }

  loading.value = true
  try {
    const res = await updateProgress(form.value)
    if (res.code === 0) {
      if (res.penalty) {
        await ElMessageBox.alert(res.penalty, '业务扣罚提示', {
          type: 'warning',
          confirmButtonText: '我知道了',
          center: true
        })
      } else {
        ElMessage.success('跟进记录已保存')
      }
      emit('success')
    } else {
      ElMessage.error(res.msg || '保存失败')
    }
  } catch (e) {
    ElMessage.error('网络错误')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.followup-form {
  padding: 4px 12px 20px;
}

.info-banner {
  background: #f8fafc;
  padding: 12px 16px;
  border-radius: 10px;
  margin-bottom: 16px;
  border-left: 4px solid #3b82f6;
}
.info-banner .pos { font-weight: 800; color: #1e293b; font-size: 15px; }
.info-banner .batch { font-size: 12px; color: #64748b; margin-top: 4px; }
.info-banner .fail-stats { margin-top: 8px; font-size: 12px; color: #475569; display: flex; align-items: center; gap: 8px; }
.info-banner .fail-stats b { color: #ef4444; font-size: 14px; }
.info-banner .fail-divider { color: #cbd5e1; }

.candidate-card {
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.candidate-label {
  font-size: 11px;
  color: #64748b;
  margin-bottom: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.candidate-main {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.candidate-name {
  font-size: 20px;
  font-weight: 800;
  color: #1e3a8a;
}
.candidate-round {
  font-size: 12px;
  color: #3b82f6;
  font-weight: 600;
  background: white;
  padding: 2px 8px;
  border-radius: 20px;
}

.status-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  width: 100%;
}
.status-group.single-option {
  grid-template-columns: 1fr;
}

:deep(.status-group .el-radio-button) {
  width: 100%;
}
:deep(.status-group .el-radio-button__inner) {
  width: 100%;
  border-radius: 10px !important;
  border: 1px solid #e2e8f0 !important;
  padding: 12px 8px;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 颜色变体 */
:deep(.status-btn.primary.is-active .el-radio-button__inner) {
  background: #3b82f6;
  border-color: #3b82f6 !important;
  color: white;
}
:deep(.status-btn.success.is-active .el-radio-button__inner) {
  background: #22c55e;
  border-color: #22c55e !important;
  color: white;
}
:deep(.status-btn.danger.is-active .el-radio-button__inner) {
  background: #ef4444;
  border-color: #ef4444 !important;
  color: white;
}
:deep(.status-btn.danger .el-radio-button__inner) {
  color: #ef4444;
  border-color: #fecaca !important;
}

.status-desc {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 8px 0 20px;
}
.arrow { font-size: 12px; color: #94a3b8; }

:deep(.el-form-item__label) {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 4px !important;
  line-height: 1.2 !important;
}

:deep(.el-input__wrapper), :deep(.el-textarea__inner) {
  box-shadow: 0 0 0 1px #e2e8f0 inset !important;
  border-radius: 8px;
}

.footer-actions {
  margin-top: 24px;
  display: flex;
  gap: 12px;
}
.footer-actions .el-button { flex: 1; height: 44px; border-radius: 12px; font-weight: bold; }
</style>
