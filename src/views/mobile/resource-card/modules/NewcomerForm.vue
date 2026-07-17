<template>
  <div class="newcomer-form">
    <el-form :model="form" ref="formRef" label-position="top" class="mobile-form">
      <div class="form-section">
        <div class="section-title">基础信息</div>
        <div class="grid-2">
          <el-form-item label="新人姓名">
            <el-input :model-value="row.candidate_name" disabled />
          </el-form-item>
          <el-form-item label="对应岗位">
            <el-input :model-value="row.position_name" disabled />
          </el-form-item>
        </div>
      </div>

      <div class="status-banner" :class="statusBannerClass">
        <el-tag :type="statusBannerTagType" effect="dark" size="large">
          {{ statusBannerText }}
        </el-tag>
        <span class="status-hint">{{ statusHint }}</span>
      </div>

      <!-- 面试通过 → 选择试岗开始日期 或 放弃入岗 -->
      <div class="form-section" v-if="row.candidate_status === 3">
        <div class="section-title">入职选择</div>
        <el-radio-group v-model="form.action_type" style="margin-bottom: 12px">
          <el-radio label="enter_trial" class="radio-pass">进入试岗</el-radio>
          <el-radio label="give_up" class="radio-fail">放弃入岗</el-radio>
        </el-radio-group>
        <el-form-item v-if="form.action_type === 'enter_trial'" label="试岗开始日期" required>
          <el-date-picker v-model="form.trial_start_date" type="date" placeholder="选择试岗开始日期" style="width: 100%" value-format="YYYY-MM-DD" />
        </el-form-item>
      </div>

      <!-- 试岗中 → 试岗结果(通过/不通过/放弃入职) + 试用期开始日期 -->
      <div class="form-section" v-if="row.candidate_status === 4">
        <div class="section-title">试岗结果与试用期</div>
        <div class="grid-2">
          <el-form-item label="试岗结果" required>
            <el-radio-group v-model="form.trial_result">
              <el-radio label="通过" class="radio-pass">通过</el-radio>
              <el-radio label="不通过" class="radio-fail">不通过</el-radio>
              <el-radio label="放弃入职" class="radio-giveup">放弃入职</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="form.trial_result === '通过'" label="试用期开始日期" required>
            <el-date-picker v-model="form.probation_start_date" type="date" placeholder="选择试用期开始日期" style="width: 100%" value-format="YYYY-MM-DD" />
          </el-form-item>
        </div>
      </div>

      <!-- 试用期 → 试用结果(是否通过) + 转正日期与薪资 -->
      <div class="form-section" v-if="row.candidate_status === 5">
        <div class="section-title">试用结果与转正</div>
        <div class="grid-2">
          <el-form-item label="试用结果" required>
            <el-radio-group v-model="form.probation_result">
              <el-radio label="通过" class="radio-pass">通过</el-radio>
              <el-radio label="不通过" class="radio-fail">不通过</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="form.probation_result === '通过'" label="转正日期" required>
            <el-date-picker v-model="form.regular_date" type="date" placeholder="选择转正日期" style="width: 100%" value-format="YYYY-MM-DD" />
          </el-form-item>
        </div>
        <el-form-item v-if="form.probation_result === '通过'" label="薪资说明">
          <el-input v-model="form.salary_desc" placeholder="例如：基本薪资+绩效" />
        </el-form-item>
      </div>

      <!-- 已完结/淘汰 状态提示 -->
      <div class="form-section" v-if="row.candidate_status === 6 || row.candidate_status < 0">
        <el-result icon="info" title="该候选人流程已完结" sub-title="无需进一步操作">
        </el-result>
      </div>

      <el-form-item label="跟进备注">
        <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="填写本次跟进的补充说明" />
      </el-form-item>

      <div class="footer-actions">
        <el-button @click="$emit('cancel')">取消</el-button>
        <el-button type="primary" :loading="loading" @click="handleSubmit" :disabled="!canSubmit">
          {{ submitBtnText }}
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
  row: { type: Object, required: true }
})
const emit = defineEmits(['success', 'cancel'])

const loading = ref(false)
const formRef = ref(null)

const form = ref({
  batch_no: props.row.batch_no,
  candidate_status: null,
  remark: '',
  action_type: 'enter_trial',
  trial_start_date: props.row.trial_start_date,
  trial_result: props.row.trial_result || '',
  probation_start_date: props.row.probation_start_date,
  probation_result: props.row.probation_result || '',
  regular_date: props.row.regular_date,
  salary_desc: props.row.salary_desc,
  interview_pass_name: props.row.interview_pass_name,
  candidate_id: props.row.candidate_id ?? null
})

const curStatus = computed(() => props.row.candidate_status)

const statusBannerClass = computed(() => {
  const map = { 3: 'status-interview-pass', 4: 'status-trial', 5: 'status-probation', 6: 'status-done' }
  return map[curStatus.value] || ''
})

const statusBannerTagType = computed(() => {
  if (curStatus.value >= 6) return 'success'
  if (curStatus.value < 0) return 'danger'
  if (curStatus.value >= 4) return 'warning'
  return 'info'
})

const statusBannerText = computed(() => {
  const map = { 3: '面试通过', 4: '试岗中', 5: '试用期', 6: '已入职', '-4': '试岗淘汰', '-5': '试用淘汰', '-8': '放弃入岗', '-9': '放弃入职' }
  return map[curStatus.value] || '跟进中'
})

const statusHint = computed(() => {
  const map = {
    3: '请选择进入试岗或放弃入岗',
    4: '请评定试岗结果，若通过则设置试用期开始日期',
    5: '请评定试用结果，若通过则设置转正日期与薪资',
    6: '该候选人已正式入职，流程已完结',
    '-4': '该候选人试岗未通过，流程已终止',
    '-5': '该候选人试用期未通过，流程已终止'
  }
  return map[curStatus.value] || ''
})

const canSubmit = computed(() => {
  const s = curStatus.value
  if (s === 3) return form.value.action_type === 'give_up' || !!form.value.trial_start_date
    if (s === 4) {
      if (form.value.trial_result === '放弃入职') return true
    return !!form.value.trial_result && (form.value.trial_result === '不通过' || !!form.value.probation_start_date)
  }
  if (s === 5) return !!form.value.probation_result && (form.value.probation_result === '不通过' || !!form.value.regular_date)
  return false
})

const submitBtnText = computed(() => {
  if (!canSubmit.value) return '请完成必填项'
  if (curStatus.value === 3 && form.value.action_type === 'give_up') return '确认放弃入岗'
  if (curStatus.value === 4 && form.value.trial_result === '放弃入职') return '确认放弃入职'
  const map = { 3: '确认进入试岗', 4: '确认提交结果', 5: '确认提交结果' }
  return map[curStatus.value] || '保存更新'
})

const getTargetStatus = () => {
  const s = curStatus.value
  if (s === 3) return form.value.action_type === 'give_up' ? -8 : 4
  if (s === 4) {
    if (form.value.trial_result === '放弃入职') return -9
    return form.value.trial_result === '通过' ? 5 : -4
  }
  if (s === 5) return form.value.probation_result === '通过' ? 6 : -5
  return null
}

const handleSubmit = async () => {
  const targetStatus = getTargetStatus()
  if (targetStatus === null) {
    ElMessage.warning('请完成当前阶段所有必填项')
    return
  }

  // 确保 candidate_id 存在
  if (!form.value.candidate_id) {
    ElMessage.error('候选人ID缺失，无法保存')
    return
  }

  form.value.candidate_status = targetStatus

  loading.value = true
  try {
    const res = await updateProgress(form.value)
    if (res.code === 0) {
      ElMessage.success('保存成功')
      emit('success')
    } else {
      ElMessage.error(res.msg || '保存失败')
    }
  } catch (err) {
    console.error('提交失败:', err)
    ElMessage.error(err?.message || '网络错误，请重试')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.newcomer-form { padding: 4px 12px; }

.form-section { margin-bottom: 24px; }
.section-title {
  font-size: 14px;
  font-weight: 800;
  color: #1e293b;
  margin-bottom: 16px;
  padding-left: 8px;
  border-left: 3px solid #cbd5e1;
  display: flex;
  align-items: center;
}
.section-title::after {
  content: "";
  flex: 1;
  height: 1px;
  background: #f1f5f9;
  margin-left: 12px;
}

.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.status-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 10px;
  margin-bottom: 20px;
  background: #f8fafc;
}
.status-banner.status-interview-pass { background: #f0fdf4; border-left: 4px solid #22c55e; }
.status-banner.status-trial { background: #fffbeb; border-left: 4px solid #f59e0b; }
.status-banner.status-probation { background: #eff6ff; border-left: 4px solid #3b82f6; }
.status-banner.status-done { background: #f1f5f9; border-left: 4px solid #94a3b8; }

.status-hint {
  font-size: 12px;
  color: #64748b;
  line-height: 1.4;
}

.radio-pass { color: #22c55e; font-weight: 600; }
.radio-fail { color: #ef4444; font-weight: 600; }
.radio-giveup { color: #f59e0b; font-weight: 600; }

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
:deep(.el-input__wrapper), :deep(.el-select__wrapper) {
  box-shadow: 0 0 0 1px #e2e8f0 inset !important;
  border-radius: 8px;
}
</style>
