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

      <div class="upload-area">
        <el-button type="primary" :loading="uploading" @click="selectFiles">选择文件导入</el-button>
        <p class="upload-tip">支持 .xlsx / .xls 格式，可多选，单次最多 20 个文件</p>
      </div>

      <div v-if="files.length > 0" class="file-list-section">
        <div class="file-list-header">
          <span>已选 {{ files.length }} 个文件</span>
          <el-button text size="small" @click="clearFiles">清空</el-button>
        </div>
        <div class="file-list">
          <div v-for="(f, i) in files" :key="i" class="file-item">
            <el-icon><Document /></el-icon>
            <span class="file-name">{{ f.name }}</span>
            <span class="file-size">{{ formatSize(f.size) }}</span>
          </div>
        </div>
        <el-button type="primary" :loading="uploading" @click="startImport" class="import-btn">
          {{ uploading ? '导入中...' : `开始导入（${files.length} 个文件）` }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAssetsStore } from '@/store/fixed-asset';
import { ElMessage } from 'element-plus';
import { Document } from '@element-plus/icons-vue';

const assetsStore = useAssetsStore();
const router = useRouter();

const files = ref<File[]>([]);
const uploading = ref(false);

function selectFiles() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx,.xls';
  input.multiple = true;

  input.onchange = () => {
    const selected = Array.from(input.files ?? []);
    if (selected.length > 20) {
      ElMessage.warning('单次最多选择 20 个文件');
      return;
    }
    files.value = selected;
    input.remove();
  };

  input.click();
}

function clearFiles() {
  files.value = [];
}

function formatSize(bytes: number) {
  if (!bytes) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) { size /= 1024; i++; }
  return `${size.toFixed(1)} ${units[i]}`;
}

async function startImport() {
  if (files.value.length === 0) return;

  uploading.value = true;
  let totalCount = 0;
  let totalSkipped = 0;
  let hasError = false;

  for (const file of files.value) {
    try {
      const result = await assetsStore.uploadExcel(file);
      totalCount += result.count ?? 0;
      totalSkipped += result.skipped ?? 0;
    } catch (e) {
      console.error(`文件 ${file.name} 导入失败`, e);
      hasError = true;
    }
  }

  if (totalCount > 0) {
    const parts = [`共导入 ${totalCount} 条资产记录`];
    if (totalSkipped > 0) parts.push(`跳过 ${totalSkipped} 条重复`);
    parts.push(`处理 ${files.value.length} 个文件`);
    ElMessage.success(parts.join('，'));
    router.push('/pc/assets-list');
  } else if (!hasError) {
    ElMessage.warning('未能从文件中解析出有效资产记录，请检查文件格式');
  } else {
    ElMessage.error('部分文件导入失败，请检查格式后重试');
  }

  uploading.value = false;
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

.upload-area {
  background: #f8fafc;
  border: 2px dashed #d1d5db;
  border-radius: 8px;
  padding: 24px;
  text-align: center;
}

.upload-tip {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 8px;
}

.file-list-section {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #1e293b;
  font-weight: 500;
  margin-bottom: 12px;
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f9fafb;
  border-radius: 6px;
  font-size: 13px;
}

.file-item .file-name {
  flex: 1;
  color: #1e293b;
}

.file-item .file-size {
  color: #94a3b8;
  font-size: 12px;
}

.import-btn {
  width: 100%;
}
</style>
