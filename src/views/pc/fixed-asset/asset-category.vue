<template>
  <div class="category-container animate-slide-up">
    <div class="table-card glass-panel">
      <div style="margin-bottom: 12px;">
        <el-button type="success" @click="showAddMajor">新增资产大类</el-button>
      </div>
      <el-table
        :data="tableData"
        row-key="rowKey"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        default-expand-all
        v-loading="store.loading"
      >
        <el-table-column label="资产大类" width="200">
          <template #default="{ row }">
            <span v-if="row.isParent" style="font-weight: 600; font-size: 14px;">{{ row.majorName }}</span>
            <span v-else style="padding-left: 24px; color: #606266;">{{ row.subName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="大类编码" width="120">
          <template #default="{ row }">
            <span v-if="row.isParent" style="font-weight: 500;">{{ row.majorCode }}</span>
          </template>
        </el-table-column>
        <el-table-column label="品类编码" width="140">
          <template #default="{ row }">
            <span v-if="!row.isParent">{{ row.subCode }}</span>
            <span v-else style="color: #909399;">（{{ row.childCount }} 个子品类）</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" fixed="right" align="center">
          <template #default="{ row }">
            <template v-if="row.isParent">
              <el-button link type="primary" @click="showAddSub(row)">新增子品类</el-button>
              <el-button link type="warning" @click="showEditMajor(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
            <template v-else>
              <el-button link type="warning" @click="showEditSub(row)">修改</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px" :close-on-click-modal="false" @close="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="130px">
        <template v-if="formType === 'editMajor'">
          <el-form-item label="资产大类名称" prop="majorName">
            <el-input v-model="form.majorName" placeholder="如：电子设备类" />
          </el-form-item>
          <el-form-item label="资产大类编码" prop="majorCode">
            <el-input v-model="form.majorCode" placeholder="如：EPC" />
          </el-form-item>
        </template>
        <template v-if="formType === 'major'">
          <el-form-item label="资产大类名称" prop="majorName">
            <el-input v-model="form.majorName" placeholder="如：电子设备类" />
          </el-form-item>
          <el-form-item label="资产大类编码" prop="majorCode">
            <el-input v-model="form.majorCode" placeholder="如：EPC" />
          </el-form-item>
        </template>
        <template v-if="formType === 'sub' || formType === 'editSub'">
          <el-form-item label="细分品类名称" prop="subName">
            <el-input v-model="form.subName" placeholder="如：手机" />
          </el-form-item>
          <el-form-item label="细分品类编码" prop="subCode">
            <el-input v-model="form.subCode" placeholder="如：PH" />
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useCategoryStore } from '@/store/asset-category';
import type { AssetCategoryRecord } from '@/api/asset-category';

const store = useCategoryStore();

interface TableRow {
  rowKey: string;
  id: number;
  majorName: string;
  majorCode: string;
  subName?: string;
  subCode?: string;
  isParent: boolean;
  hasChildren?: boolean;
  childCount: number;
  children?: TableRow[];
}

const tableData = ref<TableRow[]>([]);

watch(() => store.list, (list) => {
  const parents = list.filter(x => x.parentId === 0);
  tableData.value = parents.map(p => {
    const children = list.filter(x => x.parentId === p.id);
    return {
      rowKey: `p_${p.id}`,
      id: p.id,
      majorName: p.majorName || '',
      majorCode: p.majorCode || '',
      isParent: true,
      hasChildren: children.length > 0,
      childCount: children.length,
      children: children.map(c => ({
        rowKey: `c_${c.id}`,
        id: c.id,
        majorName: p.majorName || '',
        majorCode: p.majorCode || '',
        subName: c.subName || '',
        subCode: c.subCode || '',
        isParent: false,
        childCount: 0,
      })),
    };
  });
}, { immediate: true, deep: true });

const dialogVisible = ref(false);
const dialogTitle = ref('');
const submitLoading = ref(false);
const formRef = ref();
const editingId = ref<number | null>(null);
const formType = ref<'major' | 'sub' | 'editMajor' | 'editSub'>('major');

const form = ref<AssetCategoryRecord>({
  id: 0,
  parentId: 0,
  majorName: '',
  majorCode: '',
  subName: '',
  subCode: '',
});

const rules: Record<string, any> = {
  majorName: [{ required: true, message: '请输入资产大类名称', trigger: 'blur' }],
  majorCode: [{ required: true, message: '请输入资产大类编码', trigger: 'blur' }],
  subName: [{ required: true, message: '请输入细分品类名称', trigger: 'blur' }],
  subCode: [{ required: true, message: '请输入细分品类编码', trigger: 'blur' }],
};

async function loadData() {
  await store.fetchList({ page: 1, size: 9999 });
}

function resetForm() {
  form.value = { id: 0, parentId: 0, majorName: '', majorCode: '', subName: '', subCode: '' };
  editingId.value = null;
}

function showAddMajor() {
  resetForm();
  formType.value = 'major';
  dialogTitle.value = '新增资产大类';
  dialogVisible.value = true;
}

function showAddSub(parent: TableRow) {
  resetForm();
  formType.value = 'sub';
  form.value.parentId = parent.id;
  form.value.majorName = parent.majorName;
  form.value.majorCode = parent.majorCode;
  dialogTitle.value = `新增子品类 — ${parent.majorName}`;
  dialogVisible.value = true;
}

function showEditMajor(row: TableRow) {
  formType.value = 'editMajor';
  form.value = { id: row.id, parentId: 0, majorName: row.majorName, majorCode: row.majorCode, subName: '', subCode: '' };
  editingId.value = row.id;
  dialogTitle.value = '编辑资产大类';
  dialogVisible.value = true;
}

function showEditSub(row: TableRow) {
  formType.value = 'editSub';
  const raw = store.list.find(x => x.id === row.id);
  if (!raw) return;
  form.value = { ...raw };
  editingId.value = raw.id;
  dialogTitle.value = '修改细分品类';
  dialogVisible.value = true;
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;
  submitLoading.value = true;
  try {
    if (editingId.value) {
      await store.updateCategory({ ...form.value });
      ElMessage.success('修改成功');
    } else {
      await store.addCategory({ ...form.value });
      ElMessage.success('新增成功');
    }
    dialogVisible.value = false;
    loadData();
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败');
  } finally {
    submitLoading.value = false;
  }
}

async function handleDelete(row: TableRow) {
  const label = row.isParent ? `资产大类「${row.majorName}」及其全部子品类` : `细分品类「${row.subName}」`;
  const msg = row.isParent
    ? `确认删除${label}？删除后不可恢复。`
    : `确认删除${label}？`;
  try {
    await ElMessageBox.confirm(msg, '提示', { type: 'warning' });
    await store.removeCategory(row.id);
    ElMessage.success('删除成功');
    loadData();
  } catch {
    // cancelled
  }
}

onMounted(() => {
  loadData();
});
</script>
