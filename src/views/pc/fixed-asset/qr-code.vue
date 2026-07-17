<template>
  <div class="qr-code-container animate-slide-up">
    <div class="table-card glass-panel flex-table-card">
      <el-form :model="searchForm" inline class="search-bar">
        <el-form-item label="编码">
          <el-input v-model="searchForm.code" placeholder="输入二维码编码" clearable style="width:200px" @keyup.enter="loadData" @clear="loadData" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width:130px" @change="loadData">
            <el-option label="未绑定" value="unbound" />
            <el-option label="已绑定" value="bound" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadData">查询</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="showGenerate">批量生成</el-button>
        </el-form-item>
        <el-form-item>
          <el-button @click="handleExport">批量导出</el-button>
        </el-form-item>
      </el-form>

      <el-table
        :data="store.list"
        v-loading="store.loading"
        row-key="id"
        @sort-change="onSortChange"
      >
        <el-table-column label="二维码编码" prop="code" width="200" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status === 'unbound'" type="warning">未绑定</el-tag>
            <el-tag v-else type="success">已绑定</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="批次号" prop="batchNo" width="200" />
        <el-table-column label="绑定时间" prop="bindTime" width="180" />
        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="printQr(row)">打印</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="size"
          :total="store.total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="loadData"
          @size-change="loadData"
        />
      </div>
    </div>

    <el-dialog v-model="generateVisible" title="批量生成二维码" width="500px" :close-on-click-modal="false">
      <el-form ref="generateFormRef" :model="generateForm" :rules="generateRules" label-width="120px">
        <el-form-item label="资产大类" prop="major_code">
          <el-select v-model="generateForm.major_code" placeholder="请选择" @change="onMajorChange" style="width:100%">
            <el-option v-for="m in categoryTree" :key="m.major_code" :label="m.major_name" :value="m.major_code" />
          </el-select>
        </el-form-item>
        <el-form-item label="细分品类" prop="sub_code">
          <el-select v-model="generateForm.sub_code" placeholder="请选择" style="width:100%">
            <el-option v-for="c in subOptions" :key="c.sub_code" :label="c.sub_name" :value="c.sub_code" />
          </el-select>
        </el-form-item>
        <el-form-item label="生成数量" prop="count">
          <el-input-number v-model="generateForm.count" :min="1" :max="500" style="width:100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="generateVisible = false">取消</el-button>
        <el-button type="primary" :loading="generateLoading" @click="handleGenerate">生成</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="printVisible" title="二维码打印" width="380px" align-center>
      <div v-if="printCode" class="print-dialog-content">
        <div class="qr-box">
          <canvas ref="printCanvasRef" width="200" height="200"></canvas>
        </div>
        <div class="qr-code-text">{{ printCode }}</div>
        <p class="qr-hint">浏览器打印（Ctrl+P）或截图保存后打印</p>
      </div>
      <template #footer>
        <el-button type="primary" @click="handlePrint">打印</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import QRCode from 'qrcode';
import JSZip from 'jszip';
import { useQrCodeStore } from '@/store/qr-code';
import { getCategoryTree } from '@/api/asset-category';
import type { CategoryTreeNode } from '@/api/asset-category';

const QR_BASE_URL = import.meta.env.VITE_QR_BASE_URL;

const store = useQrCodeStore();

const page = ref(1);
const size = ref(20);

const searchForm = ref({ status: '', code: '' });

const categoryTree = ref<CategoryTreeNode[]>([]);
const subOptions = ref<{ sub_name: string; sub_code: string }[]>([]);

const generateVisible = ref(false);
const generateLoading = ref(false);
const generateFormRef = ref();
const generateForm = ref({ major_code: '', sub_code: '', count: 20 });
const generateRules: Record<string, any> = {
  major_code: [{ required: true, message: '请选择资产大类', trigger: 'change' }],
  sub_code: [{ required: true, message: '请选择细分品类', trigger: 'change' }],
  count: [{ required: true, message: '请输入数量', trigger: 'blur' }],
};

const printVisible = ref(false);
const printCanvasRef = ref<HTMLCanvasElement>();
const printCode = ref('');

async function loadData() {
  const params: any = { page: page.value, size: size.value };
  if (searchForm.value.status) params.status = searchForm.value.status;
  if (searchForm.value.code) params.code = searchForm.value.code;
  await store.fetchList(params);
}

async function handleExport() {
  if (store.list.length === 0) {
    ElMessage.warning('当前页无数据可导出');
    return;
  }
  ElMessage.info('正在生成二维码图片...');
  const zip = new JSZip();
  for (const item of store.list) {
    try {
      const blob = await generateQrImage(item.code);
      zip.file(`${item.code}.png`, blob);
    } catch {
      console.error(`生成二维码失败: ${item.code}`);
    }
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  link.download = `二维码_${dateStr}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
  ElMessage.success(`已导出 ${store.list.length} 个二维码图片`);
}

async function generateQrImage(code: string): Promise<Blob> {
  const parts = code.split('-');
  const majorCode = parts[0];
  const subCode = parts[1];
  const major = categoryTree.value.find(m => m.major_code === majorCode);
  const sub = major?.children?.find(c => c.sub_code === subCode);
  const label = major ? (major.major_name + (sub ? ' / ' + sub.sub_name : '')) : '';

  const url = `${QR_BASE_URL}/#/mobile/fixed-asset/scan-result/${code}`;
  const qrSize = 300;
  const textArea = 70;
  const canvas = document.createElement('canvas');
  canvas.width = qrSize;
  canvas.height = qrSize + textArea;
  const ctx = canvas.getContext('2d')!;

  const dataUrl = await QRCode.toDataURL(url, { width: qrSize, margin: 2 });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, qrSize, qrSize);

  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(code, qrSize / 2, qrSize + 24);
  if (label) {
    ctx.font = '13px sans-serif';
    ctx.fillText(label, qrSize / 2, qrSize + 48);
  }

  return new Promise(resolve => canvas.toBlob(b => resolve(b!), 'image/png'));
}

function onSortChange() {}

function onMajorChange(val: string) {
  generateForm.value.sub_code = '';
  const major = categoryTree.value.find(m => m.major_code === val);
  subOptions.value = major?.children || [];
}

function showGenerate() {
  generateForm.value = { major_code: '', sub_code: '', count: 20 };
  subOptions.value = [];
  generateVisible.value = true;
}

async function handleGenerate() {
  const valid = await generateFormRef.value.validate().catch(() => false);
  if (!valid) return;
  generateLoading.value = true;
  try {
    const result = await store.generateCodes({
      count: generateForm.value.count,
      major_code: generateForm.value.major_code,
      sub_code: generateForm.value.sub_code,
    });
    ElMessage.success(`成功生成 ${result.length} 个二维码`);
    generateVisible.value = false;
    loadData();
  } catch (e: any) {
    ElMessage.error(e?.message || '生成失败');
  } finally {
    generateLoading.value = false;
  }
}

async function printQr(row: any) {
  printCode.value = row.code;
  printVisible.value = true;
  await nextTick();
  if (printCanvasRef.value) {
    const url = `${QR_BASE_URL}/#/mobile/fixed-asset/scan-result/${row.code}`;
    QRCode.toCanvas(printCanvasRef.value, url, { width: 200, margin: 2 }, (err) => {
      if (err) console.error('QR生成失败:', err);
    });
  }
}

function handlePrint() {
  window.print();
}

onMounted(async () => {
  categoryTree.value = await getCategoryTree();
  loadData();
});
</script>

<style scoped>
.search-bar {
  margin-bottom: 12px;
}
.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.print-dialog-content {
  text-align: center;
}
.qr-box {
  display: inline-block;
  padding: 12px;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  margin-bottom: 12px;
}
.qr-code-text {
  font-size: 14px;
  color: #303133;
  font-family: monospace;
  margin-bottom: 8px;
}
.qr-hint {
  font-size: 12px;
  color: #909399;
}

.flex-table-card {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 100px);
}

.flex-table-card .el-table {
  flex: 1;
}
</style>
