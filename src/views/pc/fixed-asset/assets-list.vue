<template>
  <div class="assets-list-container animate-slide-up">
    <div class="filter-card glass-panel">
      <el-form :inline="true" :model="filters" class="demo-form-inline">
        <el-form-item label="资产名称">
          <el-input v-model="filters.keyword" placeholder="请输入资产名称/编码" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="资产类别">
          <el-select v-model="filters.category" placeholder="全部类别" clearable style="width: 150px">
            <el-option label="电子设备" value="电子设备" />
            <el-option label="办公家具" value="办公家具" />
            <el-option label="网络安防" value="网络及安防设备" />
          </el-select>
        </el-form-item>
        <el-form-item label="使用人">
          <el-input v-model="filters.user" placeholder="使用人姓名" clearable style="width: 120px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="使用状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="使用中" value="使用中" />
            <el-option label="闲置" value="闲置" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="assetsStore.loading" @click="handleQuery">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
        <el-form-item style="margin-left: auto;">
          <el-button type="success" :loading="importLoading" @click="triggerImport">
            <span style="margin-right: 4px;">⬆</span>导入Excel
          </el-button>
          <input ref="importFileRef" type="file" accept=".xlsx,.xls" style="display:none" @change="onImportFile" />
        </el-form-item>
      </el-form>
    </div>

    <div class="table-card glass-panel">
      <el-table :data="assetsStore.assetsList" style="width: 100%" v-loading="assetsStore.loading">
        <el-table-column label="序号" width="60" align="center">
          <template #default="{ $index }">{{ (currentPage - 1) * pageSize + $index + 1 }}</template>
        </el-table-column>
        <el-table-column prop="code" label="资产编码" width="130" />
        <el-table-column prop="name" label="资产名称" min-width="120" />
        <el-table-column prop="category" label="资产类别" width="100" />
        <el-table-column prop="model" label="规格型号" min-width="140" show-overflow-tooltip />
        <el-table-column prop="quantity" label="数量" width="70" align="center" />
        <el-table-column prop="bookAmount" label="入账金额" width="100" align="right">
          <template #default="{ row }">¥{{ row.bookAmount?.toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="department" label="使用部门" width="110" />
        <el-table-column prop="user" label="使用人" width="90" />
        <el-table-column prop="status" label="使用状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '使用中' ? 'success' : 'info'">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="showDetail(row)">详情</el-button>
            <el-button link type="warning" @click="showEdit(row)">修改</el-button>
            <el-button link type="success" @click="generateQr(row)">二维码</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper" style="display: flex; justify-content: flex-end; margin-top: 16px;">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="assetsStore.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="onPageChange"
          @current-change="onPageChange"
        />
      </div>
    </div>

    <el-drawer v-model="drawerVisible" title="资产全量履历卡片" size="650px">
      <div v-if="selectedAsset" class="drawer-detail">
        <div class="detail-section">
          <h5>基本属性</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">资产名称:</span> {{ selectedAsset.name }}</div>
            <div class="item"><span class="label">资产编码:</span> {{ selectedAsset.code }}</div>
            <div class="item"><span class="label">类别:</span> {{ selectedAsset.category }}</div>
            <div class="item"><span class="label">规格型号:</span> {{ selectedAsset.model }}</div>
            <div class="item"><span class="label">计量单位:</span> {{ selectedAsset.unit }}</div>
            <div class="item"><span class="label">数量:</span> {{ selectedAsset.quantity }}</div>
            <div class="item"><span class="label">经济用途:</span> {{ selectedAsset.economicUse }}</div>
            <div class="item"><span class="label">使用状态:</span> {{ selectedAsset.status }}</div>
          </div>
        </div>

        <div class="detail-section">
          <h5>财务属性</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">购置价格:</span> ¥{{ selectedAsset.purchasePrice }}</div>
            <div class="item"><span class="label">进项税额:</span> ¥{{ selectedAsset.inputTax }}</div>
            <div class="item"><span class="label">币别:</span> {{ selectedAsset.currency }}</div>
            <div class="item"><span class="label">变动方式:</span> {{ selectedAsset.changeMethod }}</div>
            <div class="item"><span class="label">供应商:</span> {{ selectedAsset.supplier }}</div>
            <div class="item"><span class="label">购入人:</span> {{ selectedAsset.purchaser }}</div>
            <div class="item"><span class="label">付款单号:</span> {{ selectedAsset.paymentNo }}</div>
            <div class="item"><span class="label">购置时间:</span> {{ formatDate(selectedAsset.purchaseTime) }}</div>
            <div class="item"><span class="label">使用日期:</span> {{ formatDate(selectedAsset.useDate) }}</div>
            <div class="item"><span class="label">入账金额:</span> ¥{{ selectedAsset.bookAmount }}</div>
            <div class="item"><span class="label">使用寿命:</span> {{ selectedAsset.serviceLife }} 个月</div>
            <div class="item"><span class="label">剩余寿命:</span> {{ selectedAsset.remainingLife }} 个月</div>
            <div class="item"><span class="label">累计折旧:</span> ¥{{ selectedAsset.accumulatedDepreciation }}</div>
            <div class="item"><span class="label">减值准备:</span> ¥{{ selectedAsset.impairmentProvision }}</div>
            <div class="item"><span class="label">预计残值率:</span> {{ (selectedAsset.salvageRate * 100).toFixed(0) }}%</div>
            <div class="item"><span class="label">预计净残值:</span> ¥{{ selectedAsset.estimatedSalvageValue }}</div>
            <div class="item"><span class="label">净值:</span> ¥{{ selectedAsset.netAmount }}</div>
            <div class="item"><span class="label">凭证号:</span> {{ selectedAsset.voucherNo }}</div>
          </div>
        </div>

        <div class="detail-section">
          <h5>归属与责任</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">归属单位:</span> {{ selectedAsset.company }}</div>
            <div class="item"><span class="label">使用部门:</span> {{ selectedAsset.department }}</div>
            <div class="item"><span class="label">部门负责人:</span> {{ selectedAsset.manager }}</div>
            <div class="item"><span class="label">使用人:</span> {{ selectedAsset.user }}</div>
            <div class="item"><span class="label">存放地点:</span> {{ selectedAsset.location }}</div>
            <div class="item"><span class="label">备注:</span> {{ selectedAsset.remark || '无' }}</div>
          </div>
        </div>
      </div>
    </el-drawer>

    <el-dialog v-model="qrVisible" title="资产盘点码 (扫码盘点)" width="350px" align-center>
      <div v-if="selectedAsset" class="qr-dialog-content">
        <div class="qr-box">
          <div class="simulated-qr">
            <span class="qr-pixel"></span>
            <div class="qr-brand">ASSETS SYSTEM</div>
          </div>
        </div>
        <div class="qr-info">
          <h3>{{ selectedAsset.name }}</h3>
          <p>编码: {{ selectedAsset.code }}</p>
          <p>使用人: {{ selectedAsset.user }}</p>
        </div>
      </div>
      <template #footer>
        <el-button type="primary" @click="qrVisible = false">打印条码</el-button>
      </template>
    </el-dialog>

    <!-- 修改资产对话框 -->
    <el-dialog v-model="editVisible" title="修改资产" width="650px" align-center>
      <div v-if="editForm" class="edit-form">
        <div class="detail-section">
          <h5>基本属性</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">资产名称:</span> {{ editForm.name || '-' }}</div>
            <div class="item"><span class="label">资产编码:</span> {{ editForm.code || '-' }}</div>
            <div class="item"><span class="label">类别:</span> {{ editForm.category || '-' }}</div>
            <div class="item"><span class="label">规格型号:</span> {{ editForm.model || '-' }}</div>
            <div class="item"><span class="label">计量单位:</span> {{ editForm.unit || '-' }}</div>
            <div class="item"><span class="label">数量:</span> {{ editForm.quantity || '-' }}</div>
            <div class="item"><span class="label">经济用途:</span> {{ editForm.economicUse || '-' }}</div>
            <div class="item"><span class="label">使用状态:</span>
              <el-select v-model="editForm.status" size="small" style="width: 120px">
                <el-option label="使用中" value="使用中" />
                <el-option label="闲置" value="闲置" />
                <el-option label="借出" value="借出" />
                <el-option label="维修中" value="维修中" />
                <el-option label="已报废" value="已报废" />
              </el-select>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h5>财务属性</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">购置价格:</span> ¥{{ editForm.purchasePrice || 0 }}</div>
            <div class="item"><span class="label">进项税额:</span> ¥{{ editForm.inputTax || 0 }}</div>
            <div class="item"><span class="label">币别:</span> {{ editForm.currency || '-' }}</div>
            <div class="item"><span class="label">变动方式:</span> {{ editForm.changeMethod || '-' }}</div>
            <div class="item"><span class="label">供应商:</span> {{ editForm.supplier || '-' }}</div>
            <div class="item"><span class="label">购入人:</span> {{ editForm.purchaser || '-' }}</div>
            <div class="item"><span class="label">付款单号:</span> {{ editForm.paymentNo || '-' }}</div>
            <div class="item"><span class="label">购置时间:</span> {{ formatDate(editForm.purchaseTime) }}</div>
            <div class="item"><span class="label">使用日期:</span> {{ formatDate(editForm.useDate) }}</div>
            <div class="item"><span class="label">入账金额:</span> ¥{{ editForm.bookAmount || 0 }}</div>
            <div class="item"><span class="label">使用寿命:</span> {{ editForm.serviceLife || 0 }} 个月</div>
            <div class="item"><span class="label">剩余寿命:</span> {{ editForm.remainingLife || 0 }} 个月</div>
            <div class="item"><span class="label">累计折旧:</span> ¥{{ editForm.accumulatedDepreciation || 0 }}</div>
            <div class="item"><span class="label">减值准备:</span> ¥{{ editForm.impairmentProvision || 0 }}</div>
            <div class="item"><span class="label">预计残值率:</span> {{ ((editForm.salvageRate || 0) * 100).toFixed(0) }}%</div>
            <div class="item"><span class="label">预计净残值:</span> ¥{{ editForm.estimatedSalvageValue || 0 }}</div>
            <div class="item"><span class="label">净值:</span> ¥{{ editForm.netAmount || 0 }}</div>
            <div class="item"><span class="label">凭证号:</span> {{ editForm.voucherNo || '-' }}</div>
          </div>
        </div>

        <div class="detail-section">
          <h5>归属与责任</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">归属单位:</span> {{ editForm.company || '-' }}</div>
            <div class="item"><span class="label">使用部门:</span> {{ editForm.department || '-' }}</div>
            <div class="item"><span class="label">部门负责人:</span> {{ editForm.manager || '-' }}</div>
            <div class="item"><span class="label">使用人:</span> {{ editForm.user || '-' }}</div>
            <div class="item"><span class="label">存放地点:</span> {{ editForm.location || '-' }}</div>
            <div class="item"><span class="label">备注:</span> {{ editForm.remark || '-' }}</div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editLoading" @click="handleEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAssetsStore, type AssetRecord } from '@/store/fixed-asset';
import { ElMessage } from 'element-plus';

const assetsStore = useAssetsStore();

const filters = ref({
  keyword: '',
  category: '',
  user: '',
  status: '',
});

const currentPage = ref(1);
const pageSize = ref(20);
const drawerVisible = ref(false);
const qrVisible = ref(false);
const editVisible = ref(false);
const editLoading = ref(false);
const selectedAsset = ref<AssetRecord | null>(null);
const editForm = ref<AssetRecord | null>(null);
const importLoading = ref(false);
const importFileRef = ref<HTMLInputElement | null>(null);

function triggerImport() {
  importFileRef.value?.click();
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return dateStr.split('T')[0];
}

async function onImportFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  importLoading.value = true;
  try {
    const result = await assetsStore.uploadExcel(file);
    if (result.count === 0) {
      ElMessage.warning('未能从文件中解析出有效资产记录，请检查文件格式');
    } else {
      ElMessage.success(`批量导入成功！共导入 ${result.count} 条资产记录`);
      loadData(); // 刷新列表
    }
  } catch (e) {
    ElMessage.error('导入失败，请检查文件格式');
    console.error(e);
  } finally {
    importLoading.value = false;
    input.value = '';
  }
}

async function loadData() {
  await assetsStore.fetchList({
    page: currentPage.value,
    size: pageSize.value,
    keyword: filters.value.keyword,
    category: filters.value.category,
    user: filters.value.user,
    status: filters.value.status,
  });
}

function handleQuery() {
  currentPage.value = 1;
  loadData();
}

function resetQuery() {
  filters.value.keyword = '';
  filters.value.category = '';
  filters.value.user = '';
  filters.value.status = '';
  currentPage.value = 1;
  loadData();
}

function onPageChange() {
  loadData();
}

function showDetail(row: AssetRecord) {
  selectedAsset.value = row;
  drawerVisible.value = true;
}

function generateQr(row: AssetRecord) {
  selectedAsset.value = row;
  qrVisible.value = true;
}

function showEdit(row: AssetRecord) {
  editForm.value = { ...row };
  editVisible.value = true;
}

async function handleEdit() {
  if (!editForm.value) return;
  editLoading.value = true;
  try {
    await assetsStore.updateAsset(editForm.value.id, { status: editForm.value.status });
    ElMessage.success('修改成功');
    editVisible.value = false;
    loadData();
  } catch (e) {
    ElMessage.error('修改失败');
    console.error(e);
  } finally {
    editLoading.value = false;
  }
}

onMounted(() => {
  loadData();
});
</script>

<style scoped>
.assets-list-container {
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

.drawer-detail {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 0 10px;
}

.detail-section h5 {
  font-size: 14px;
  color: #1890ff;
  border-left: 3px solid #1890ff;
  padding-left: 8px;
  margin-bottom: 12px;
  font-weight: 600;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  background: #f8fafc;
  padding: 16px;
  border-radius: 8px;
}

.detail-grid .item {
  font-size: 13px;
  color: #334155;
  display: flex;
  align-items: center;
}

.detail-grid .label {
  color: #64748b;
  width: 90px;
  flex-shrink: 0;
}

.qr-dialog-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 10px 0;
}

.qr-box {
  width: 180px;
  height: 180px;
  background: #fff;
  border: 1px dashed #cbd5e1;
  padding: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.simulated-qr {
  width: 100%;
  height: 100%;
  background: linear-gradient(45deg, #1890ff 25%, transparent 25%),
              linear-gradient(-45deg, #1890ff 25%, transparent 25%),
              linear-gradient(45deg, transparent 75%, #1890ff 75%),
              linear-gradient(-45deg, transparent 75%, #1890ff 75%);
  background-size: 16px 16px;
  background-color: #f1f5f9;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.qr-brand {
  background: #fff;
  color: #1890ff;
  font-size: 10px;
  font-weight: bold;
  padding: 4px 8px;
  border: 2px solid #1890ff;
  border-radius: 4px;
}

.qr-info {
  text-align: center;
}

.qr-info h3 {
  font-size: 16px;
  color: #1e293b;
}

.qr-info p {
  font-size: 12px;
  color: #64748b;
  margin-top: 4px;
}
</style>