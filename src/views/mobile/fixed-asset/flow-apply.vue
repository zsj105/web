<template>
  <div class="apply-container animate-slide-up">
    <div class="apply-form-card glass-panel">
      <van-form @submit="onSubmit">
        <!-- 业务类型 -->
        <van-field
          name="type"
          label="申请类型"
          placeholder="请选择"
          is-link
          readonly
          v-model="form.type"
          @click="showTypePicker = true"
        />
        <van-popup v-model:show="showTypePicker" position="bottom">
          <van-picker
            :columns="types"
            @confirm="onConfirmType"
            @cancel="showTypePicker = false"
          />
        </van-popup>

        <!-- 申请资产名称 -->
        <van-field
          v-model="form.assetName"
          name="assetName"
          label="资产名称"
          placeholder="请输入拟领用/退库的资产名称"
          :rules="[{ required: true, message: '请填写资产名称' }]"
        />

        <!-- 规格型号 -->
        <van-field
          v-model="form.model"
          name="model"
          label="规格型号"
          placeholder="如：i5/16G/512G 电脑"
        />

        <!-- 数量 -->
        <van-field name="stepper" label="申请数量">
          <template #input>
            <van-stepper v-model="form.quantity" :min="1" :max="10" />
          </template>
        </van-field>

        <!-- 申请部门 -->
        <van-field
          v-model="form.department"
          name="department"
          label="申请部门"
          readonly
        />

        <!-- 申请人 -->
        <van-field
          v-model="form.userName"
          name="userName"
          label="申请人"
          readonly
        />

        <!-- 申请原因 -->
        <van-field
          v-model="form.reason"
          rows="3"
          autosize
          label="申请原因"
          type="textarea"
          maxlength="150"
          placeholder="请简要说明资产用途或流转原因..."
          show-word-limit
          :rules="[{ required: true, message: '请填写申请原因' }]"
        />

        <!-- 模拟电子签名区 -->
        <div class="signature-section">
          <span class="sig-label">电子签名确认</span>
          <div class="sig-pad" @click="handleSign">
            <span v-if="!signed">点击在此处进行指纹/手写签名确认</span>
            <div v-else class="sig-name">童云辉 (已通过企微身份盾加密确认)</div>
          </div>
        </div>

        <div style="margin: 24px 16px 8px 16px;">
          <van-button round block type="primary" native-type="submit">
            提交审批
          </van-button>
        </div>
      </van-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast, showLoadingToast, closeToast } from 'vant';

const router = useRouter();

const showTypePicker = ref(false);
const signed = ref(false);

const types = [
  { text: '资产领用', value: '领用' },
  { text: '资产退库', value: '退库' },
  { text: '资产调拨', value: '调拨' },
  { text: '资产报废', value: '报废' },
];

const form = ref({
  type: '资产领用',
  assetName: '',
  model: '',
  quantity: 1,
  department: '财务中心',
  userName: '童云辉',
  reason: '',
});

function onConfirmType(selected: any) {
  form.value.type = selected.selectedOptions[0].text;
  showTypePicker.value = false;
}

function handleSign() {
  signed.value = true;
  showToast('签名确认成功！');
}

async function onSubmit() {
  if (!signed.value) {
    showToast('提交前必须先点击电子签名确认！');
    return;
  }
  
  showLoadingToast({ message: '提交审批流...', forbidClick: true });
  await new Promise((resolve) => setTimeout(resolve, 1000));
  closeToast();
  
  showToast({
    type: 'success',
    message: '申请已成功推送至企业微信审批流！',
    onClose: () => {
      // 重置表单并返回主页
      form.value.assetName = '';
      form.value.model = '';
      form.value.reason = '';
      signed.value = false;
      router.push('/mobile/home');
    }
  });
}
</script>

<style scoped>
.apply-container {
  padding: 16px;
  height: 100%;
}

.apply-form-card {
  background: #fff;
  padding: 10px 0;
  border-radius: var(--radius-md);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.02);
}

:deep(.van-cell) {
  font-size: 13px;
  padding: 14px 16px;
}

.signature-section {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sig-label {
  font-size: 13px;
  color: #64748b;
}

.sig-pad {
  height: 80px;
  border: 1px dashed #cbd5e1;
  background: #f8fafc;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #94a3b8;
  cursor: pointer;
  transition: var(--transition-smooth);
}

.sig-pad:hover {
  background: #f1f5f9;
}

.sig-name {
  color: var(--qy-success);
  font-size: 13px;
  font-weight: bold;
}
</style>
