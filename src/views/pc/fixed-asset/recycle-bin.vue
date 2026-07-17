<template>
  <div class="recycle-bin-container animate-slide-up">
    <div class="filter-card glass-panel">
      <el-form :inline="true" :model="filters" class="demo-form-inline">
        <el-form-item label="资产名称/编码">
          <el-input v-model="filters.keyword" placeholder="请输入资产名称或编码" clearable style="width: 220px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="assetsStore.recycleLoading" @click="handleQuery">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>

      </el-form>
    </div>

    <div class="table-card glass-panel">
      <div v-if="selectedRows.length > 0" class="batch-bar">
        <span class="batch-info">已选择 <strong>{{ selectedRows.length }}</strong> 项</span>
        <el-button type="success" size="small" @click="handleBatchRestore" :loading="restoreLoading">批量恢复</el-button>
      </div>
      <el-table :data="assetsStore.recycleList" style="width: 100%" v-loading="assetsStore.recycleLoading" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="code" label="资产编码" width="130" />
        <el-table-column prop="name" label="资产名称" min-width="120" />
        <el-table-column prop="category" label="资产类别" width="100" />
        <el-table-column prop="qrCode" label="新编码" width="160" />
        <el-table-column prop="model" label="规格型号" min-width="140" show-overflow-tooltip />
        <el-table-column prop="department" label="使用部门" width="110" />
        <el-table-column prop="user" label="使用人" width="90" />
        <el-table-column label="删除时间" width="150" align="center">
          <template #default="{ row }">
            <span :style="{ color: getDeleteTimeColor(row.deleteTime) }">
              {{ formatDeleteTime(row.deleteTime) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="success" @click="handleRestore(row)">恢复</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper" style="display: flex; justify-content: flex-end; margin-top: 16px;">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="assetsStore.recycleTotal"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="onPageChange"
          @current-change="onPageChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAssetsStore, type AssetRecord } from '@/store/fixed-asset';
import { ElMessage, ElMessageBox } from 'element-plus';

const assetsStore = useAssetsStore();

const filters = ref({
  keyword: '',
});

const currentPage = ref(1);
const pageSize = ref(20);
const selectedRows = ref<AssetRecord[]>([]);
const restoreLoading = ref(false);

async function loadData() {
  await assetsStore.fetchRecycleBin({
    page: currentPage.value,
    size: pageSize.value,
    keyword: filters.value.keyword,
  });
}

function handleQuery() {
  currentPage.value = 1;
  loadData();
}

function resetQuery() {
  filters.value.keyword = '';
  currentPage.value = 1;
  loadData();
}

function onPageChange() {
  loadData();
}

function handleSelectionChange(rows: AssetRecord[]) {
  selectedRows.value = rows;
}

function formatDeleteTime(deleteTime?: string): string {
  if (!deleteTime) return '-';
  const now = new Date();
  const deleteDate = new Date(deleteTime);
  const diffMs = now.getTime() - deleteDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes}分钟前`;
    }
    return `${diffHours}小时前`;
  }
  if (diffDays === 1) return '昨天';
  if (diffDays < 30) return `${diffDays}天前`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}个月前`;
}

function getDeleteTimeColor(deleteTime?: string): string {
  if (!deleteTime) return '#64748b';
  const now = new Date();
  const deleteDate = new Date(deleteTime);
  const diffDays = Math.floor((now.getTime() - deleteDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays >= 25) return '#f59e0b';
  return '#ef4444';
}

async function handleRestore(row: AssetRecord) {
  try {
    await ElMessageBox.confirm(
      `确定要恢复资产「${row.name}」(${row.code})吗？`,
      '恢复确认',
      { confirmButtonText: '恢复', cancelButtonText: '取消', type: 'success' }
    );
    restoreLoading.value = true;
    await assetsStore.restoreBatch([row.id]);
    ElMessage.success('恢复成功');
    selectedRows.value = [];
    loadData();
  } catch {
    // 取消或失败都不处理
  } finally {
    restoreLoading.value = false;
  }
}

async function handleBatchRestore() {
  if (selectedRows.value.length === 0) return;
  try {
    await ElMessageBox.confirm(
      `确定要恢复选中的 ${selectedRows.value.length} 项资产吗？`,
      '批量恢复确认',
      { confirmButtonText: '恢复', cancelButtonText: '取消', type: 'success' }
    );
    restoreLoading.value = true;
    const ids = selectedRows.value.map(r => r.id);
    await assetsStore.restoreBatch(ids);
    ElMessage.success('批量恢复成功');
    selectedRows.value = [];
    loadData();
  } catch {
    // 取消或失败都不处理
  } finally {
    restoreLoading.value = false;
  }
}

onMounted(() => {
  loadData();
});
</script>

<style scoped>
.recycle-bin-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  min-height: 0;
}

.filter-card {
  flex-shrink: 0;
  padding: 16px 24px;
  background: #fff;
  border-radius: var(--radius-md);
}

.table-card {
  flex: 1;
  background: #fff;
  padding: 20px;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.table-card :deep(.el-table) {
  flex: 1;
}

.batch-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  margin-bottom: 12px;
  background: #f0fdf4;
  border: 1px solid #86efac;
  border-radius: 6px;
  font-size: 13px;
  color: #166534;
}

.batch-bar .batch-info {
  flex: 1;
}

.batch-bar .batch-info strong {
  font-size: 15px;
  margin: 0 4px;
}

</style>
