<template>
  <div class="excel-import-container animate-slide-up">
    <div class="import-card glass-panel">
      <div class="import-header">
        <span class="excel-icon">📄</span>
        <div class="import-title">
          <h4>固定资产Excel导入</h4>
          <p>支持上传固定资产 Excel 模板，自动解析并批量导入</p>
        </div>
      </div>

      <div class="template-status-bar">
        <span class="status-indicator success"></span>
        <div class="status-info">
          <h5>上传 Excel 文件直接导入</h5>
          <p>支持 .xlsx / .xls 格式</p>
        </div>
        <input ref="fileInputRef" type="file" accept=".xlsx,.xls" style="display:none" @change="onFileSelected" />
        <el-button type="primary" :loading="uploading" @click="triggerFileSelect">选择文件导入</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAssetsStore } from '@/store/fixed-asset';
import { ElMessage } from 'element-plus';

const assetsStore = useAssetsStore();
const router = useRouter();

const uploading = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);

function triggerFileSelect() {
  fileInputRef.value?.click();
}

async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploading.value = true;
  try {
    const result = await assetsStore.uploadExcel(file);
    if (result.count === 0) {
      ElMessage.warning('未能从文件中解析出有效资产记录，请检查文件格式');
    } else {
      ElMessage.success(`批量导入成功！共导入 ${result.count} 条资产记录`);
      router.push('/pc/assets-list');
    }
  } catch (e) {
    ElMessage.error('导入失败，请检查文件格式');
    console.error(e);
  } finally {
    uploading.value = false;
    input.value = '';
  }
}
</script>

<style scoped>
.excel-import-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.import-card {
  background: #fff;
  padding: 24px;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.import-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.excel-icon {
  font-size: 32px;
  background: rgba(82, 196, 26, 0.1);
  padding: 8px;
  border-radius: 8px;
  color: var(--qy-success);
}

.import-title h4 {
  font-size: 15px;
  color: #1e293b;
  font-weight: 600;
}

.import-title p {
  font-size: 12px;
  color: #64748b;
  margin-top: 2px;
}

.template-status-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  padding: 16px;
  border-radius: 8px;
}

.status-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.status-indicator.success {
  background-color: var(--qy-success);
  box-shadow: 0 0 8px var(--qy-success);
}

.status-info {
  flex: 1;
}

.status-info h5 {
  font-size: 13px;
  color: #166534;
  font-weight: 600;
}

.status-info p {
  font-size: 11px;
  color: #15803d;
  margin-top: 2px;
}

.preview-card {
  background: #fff;
  padding: 24px;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.preview-header h5 {
  font-size: 14px;
  color: #1e293b;
  font-weight: 600;
}
</style>