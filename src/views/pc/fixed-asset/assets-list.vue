<template>
  <div class="assets-list-container animate-slide-up">
    <div class="filter-card glass-panel">
      <el-form :inline="true" :model="filters" class="demo-form-inline">
        <el-form-item label="资产名称">
          <el-input v-model="filters.keyword" placeholder="请输入资产名称/编码" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="资产大类">
          <el-select v-model="filters.categoryLv1Code" placeholder="全部大类" clearable style="width: 150px" @change="onMajorFilterChange">
            <el-option v-for="m in categoryTree" :key="m.major_code" :label="m.major_name" :value="m.major_code" />
          </el-select>
        </el-form-item>
        <el-form-item label="使用部门">
          <el-input v-model="filters.department" placeholder="部门名称" clearable style="width: 120px" @keyup.enter="handleQuery" />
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
          <el-button type="success" @click="showAdd">新增</el-button>
        </el-form-item>
        <el-form-item style="margin-left: auto;">
          <el-button :loading="exportLoading" @click="handleExport">导出Excel</el-button>
          <el-button type="success" :loading="importLoading" @click="triggerImport">
            <span style="margin-right: 4px;">⬆</span>导入Excel
          </el-button>
          <input ref="importFileRef" type="file" accept=".xlsx,.xls" style="display:none" @change="onImportFile" />
        </el-form-item>
      </el-form>
    </div>

    <div class="table-card glass-panel">
      <div v-if="selectedRows.length > 0" class="batch-bar">
        <span class="batch-info">已选择 <strong>{{ selectedRows.length }}</strong> 项</span>
        <el-button type="danger" size="small" @click="handleBatchDelete" :loading="batchDeleteLoading">批量删除</el-button>
      </div>
      <el-table :data="assetsStore.assetsList" style="width: 100%" v-loading="assetsStore.loading" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="code" label="资产编码" width="130" />
        <el-table-column prop="name" label="资产名称" min-width="120" />
        <el-table-column prop="category" label="资产类别" width="100" />
        <el-table-column prop="qrCode" label="新编码" width="160" />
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
            <el-button link type="info" @click="showLogs(row)">日志</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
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
            <div class="item"><span class="label">新编码:</span> {{ selectedAsset.qrCode || '-' }}</div>
            <div class="item"><span class="label">类别:</span> {{ selectedAsset.category }}</div>
            <div class="item"><span class="label">资产大类:</span> {{ selectedAsset.categoryLv1Name || '-' }}</div>
            <div class="item"><span class="label">细分品类:</span> {{ selectedAsset.categoryLv2Name || '-' }}</div>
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
          <canvas ref="qrCanvasRef" width="180" height="180"></canvas>
        </div>
        <div class="qr-info">
          <h3>{{ selectedAsset.name }}</h3>
          <p>编码: {{ selectedAsset.code }}</p>
          <p>使用人: {{ selectedAsset.user }}</p>
        </div>
        <p class="qr-tip">扫码查看最新资产详情</p>
      </div>
    </el-dialog>

    <!-- 操作日志弹窗 -->
    <el-dialog v-model="logVisible" title="操作日志" width="560px" destroy-on-close>
      <div v-loading="logLoading" class="log-timeline">
        <div v-for="(log, i) in logList" :key="i" class="log-item">
          <div class="log-dot" :style="{ background: logActionColor(log.action_type) }"></div>
          <div class="log-body">
            <div class="log-header">
              <el-tag size="small" :type="logActionTag(log.action_type)">{{ logActionLabel(log.action_type) }}</el-tag>
              <span class="log-time">{{ formatTime(log.create_time) }}</span>
            </div>
            <div class="log-content">{{ log.content }}</div>
            <div class="log-operator">操作人：{{ log.create_name }}</div>
          </div>
        </div>
        <el-empty v-if="!logLoading && logList.length === 0" description="暂无操作日志" />
      </div>
    </el-dialog>

    <!-- 修改资产对话框 -->
    <el-dialog v-model="editVisible" title="修改资产" width="650px" align-center>
      <div v-if="editForm" class="edit-form">
        <div class="detail-section">
          <h5>基本属性</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">资产名称:</span> {{ editForm.name || '-' }}</div>
            <div class="item"><span class="label">资产编码:</span> {{ editForm.code || '-' }}</div>
            <div class="item" style="flex-wrap:wrap"><span class="label">资产大类:</span>
              <el-select v-model="editForm.categoryLv1Code" size="small" style="width:150px" placeholder="选择大类" @change="onEditMajorChange">
                <el-option v-for="m in categoryTree" :key="m.major_code" :label="m.major_name" :value="m.major_code" />
              </el-select>
            </div>
            <div class="item"><span class="label">细分品类:</span>
              <el-select v-model="editForm.categoryLv2Code" size="small" style="width:150px" placeholder="选择品类" :disabled="!editForm.categoryLv1Code">
                <el-option v-for="s in editSubOptions" :key="s.sub_code" :label="s.sub_name" :value="s.sub_code" />
              </el-select>
            </div>
            <div class="item"><span class="label">规格型号:</span>
              <el-input v-model="editForm.model" size="small" style="width: 160px" />
            </div>
            <div class="item"><span class="label">计量单位:</span>
              <el-input v-model="editForm.unit" size="small" style="width: 120px" />
            </div>
            <div class="item"><span class="label">数量:</span>
              <el-input-number v-model="editForm.quantity" :min="1" size="small" style="width: 120px" />
            </div>
            <div class="item"><span class="label">经济用途:</span>
              <el-input v-model="editForm.economicUse" size="small" style="width: 160px" />
            </div>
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
          <h5>财务属性 <span class="section-sub">（残值率/减值准备修改后需重新查看页面触发折旧重算）</span></h5>
          <div class="detail-grid">
            <div class="item"><span class="label">购置价格:</span> <el-input-number v-model="editForm.purchasePrice" :precision="2" :min="0" size="small" controls-position="right" style="width:140px" /></div>
            <div class="item"><span class="label">进项税额:</span> <el-input-number v-model="editForm.inputTax" :precision="2" :min="0" size="small" controls-position="right" style="width:140px" /></div>
            <div class="item"><span class="label">币别:</span> <el-input v-model="editForm.currency" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">变动方式:</span> <el-input v-model="editForm.changeMethod" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">供应商:</span> <el-input v-model="editForm.supplier" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">购入人:</span> <el-input v-model="editForm.purchaser" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">付款单号:</span> <el-input v-model="editForm.paymentNo" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">购置时间:</span> <el-date-picker v-model="editForm.purchaseTime" type="date" value-format="YYYY-MM-DDTHH:mm:ss" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">使用日期:</span> <el-date-picker v-model="editForm.useDate" type="date" value-format="YYYY-MM-DDTHH:mm:ss" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">入账金额:</span> <el-input-number v-model="editForm.bookAmount" :precision="2" :min="0" size="small" controls-position="right" style="width:140px" /></div>
            <div class="item"><span class="label">使用寿命:</span> <el-input-number v-model="editForm.serviceLife" :min="0" size="small" controls-position="right" style="width:140px" /><span style="margin-left:4px;color:#94a3b8;font-size:12px">月</span></div>
            <div class="item"><span class="label">剩余寿命:</span> <span class="auto-calc">{{ editForm.remainingLife || 0 }} 月</span></div>
            <div class="item"><span class="label">累计折旧:</span> <span class="auto-calc">¥{{ editForm.accumulatedDepreciation || 0 }}</span></div>
            <div class="item"><span class="label">减值准备:</span> <el-input-number v-model="editForm.impairmentProvision" :precision="2" :min="0" size="small" controls-position="right" style="width:140px" /></div>
            <div class="item"><span class="label">预计残值率:</span> <el-input-number v-model="editForm.salvageRate" :precision="0" :step="1" :min="0" :max="100" size="small" controls-position="right" style="width:140px" /><span style="margin-left:4px;color:#94a3b8;font-size:12px">%</span></div>
            <div class="item"><span class="label">预计净残值:</span> <span class="auto-calc">¥{{ editForm.estimatedSalvageValue || 0 }}</span></div>
            <div class="item"><span class="label">净值:</span> <span class="auto-calc">¥{{ editForm.netAmount || 0 }}</span></div>
            <div class="item"><span class="label">凭证号:</span> <el-input v-model="editForm.voucherNo" size="small" style="width:140px" /></div>
          </div>
        </div>

        <div class="detail-section">
          <h5>归属与责任</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">归属单位:</span> <el-input v-model="editForm.company" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">使用部门:</span> <el-input v-model="editForm.department" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">部门负责人:</span> <el-input v-model="editForm.manager" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">使用人:</span> <el-input v-model="editForm.user" size="small" style="width:140px" /></div>
            <div class="item"><span class="label">存放地点:</span> <el-input v-model="editForm.location" size="small" style="width:140px" /></div>
            <div class="item" style="flex-direction:column;align-items:stretch;gap:4px"><span class="label">备注:</span> <el-input v-model="editForm.remark" type="textarea" :rows="2" size="small" /></div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editLoading" @click="handleEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 新增资产对话框 -->
    <el-dialog v-model="addVisible" title="新增资产" width="650px" align-center>
      <div class="edit-form">
        <div class="detail-section">
          <h5>基本属性</h5>
          <div class="detail-grid">
            <div class="item"><span class="label"><span style="color:#f56c6c">*</span> 资产名称:</span> <el-input v-model="addForm.name" size="small" placeholder="必填" /></div>
            <div class="item" style="flex-wrap:wrap"><span class="label">资产大类:</span>
              <el-select v-model="addForm.categoryLv1Code" size="small" style="width:180px" placeholder="选择大类" @change="onAddMajorChange">
                <el-option v-for="m in categoryTree" :key="m.major_code" :label="m.major_name" :value="m.major_code" />
              </el-select>
            </div>
            <div class="item"><span class="label">细分品类:</span>
              <el-select v-model="addForm.categoryLv2Code" size="small" style="width:180px" placeholder="选择品类" :disabled="!addForm.categoryLv1Code">
                <el-option v-for="s in addSubOptions" :key="s.sub_code" :label="s.sub_name" :value="s.sub_code" />
              </el-select>
            </div>
            <div class="item"><span class="label">规格型号:</span> <el-input v-model="addForm.model" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">计量单位:</span> <el-input v-model="addForm.unit" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">数量:</span> <el-input-number v-model="addForm.quantity" :min="1" size="small" controls-position="right" style="width:180px" /></div>
            <div class="item"><span class="label">经济用途:</span> <el-input v-model="addForm.economicUse" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">使用状态:</span>
              <el-select v-model="addForm.status" size="small" style="width:180px">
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
            <div class="item"><span class="label">归属单位:</span> <el-input v-model="addForm.company" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">购置价格:</span> <el-input-number v-model="addForm.purchasePrice" :precision="2" :min="0" size="small" controls-position="right" style="width:180px" /></div>
            <div class="item"><span class="label">进项税额:</span> <el-input-number v-model="addForm.inputTax" :precision="2" :min="0" size="small" controls-position="right" style="width:180px" /></div>
            <div class="item"><span class="label">币别:</span> <el-input v-model="addForm.currency" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">变动方式:</span> <el-input v-model="addForm.changeMethod" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">供应商:</span> <el-input v-model="addForm.supplier" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">购入人:</span> <el-input v-model="addForm.purchaser" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">付款单号:</span> <el-input v-model="addForm.paymentNo" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">购置时间:</span> <el-date-picker v-model="addForm.purchaseTime" type="date" value-format="YYYY-MM-DDTHH:mm:ss" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">使用日期:</span> <el-date-picker v-model="addForm.useDate" type="date" value-format="YYYY-MM-DDTHH:mm:ss" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">入账金额:</span> <el-input-number v-model="addForm.bookAmount" :precision="2" :min="0" size="small" controls-position="right" style="width:180px" /></div>
            <div class="item"><span class="label">使用寿命:</span> <el-input-number v-model="addForm.serviceLife" :min="0" size="small" controls-position="right" style="width:180px" /><span style="margin-left:4px;color:#94a3b8;font-size:12px">月</span></div>
            <div class="item"><span class="label">减值准备:</span> <el-input-number v-model="addForm.impairmentProvision" :precision="2" :min="0" size="small" controls-position="right" style="width:180px" /></div>
            <div class="item"><span class="label">残值率:</span> <el-input-number v-model="addForm.salvageRate" :precision="0" :step="1" :min="0" :max="100" size="small" controls-position="right" style="width:180px" /><span style="margin-left:4px;color:#94a3b8;font-size:12px">%</span></div>
            <div class="item"><span class="label">凭证号:</span> <el-input v-model="addForm.voucherNo" size="small" style="width:180px" /></div>
          </div>
        </div>
        <div class="detail-section">
          <h5>归属与责任</h5>
          <div class="detail-grid">
            <div class="item"><span class="label">使用部门:</span> <el-input v-model="addForm.department" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">部门负责人:</span> <el-input v-model="addForm.manager" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">使用人:</span> <el-input v-model="addForm.user" size="small" style="width:180px" /></div>
            <div class="item"><span class="label">存放地点:</span> <el-input v-model="addForm.location" size="small" style="width:180px" /></div>
            <div class="item" style="flex-direction:column;align-items:stretch;gap:4px"><span class="label">备注:</span> <el-input v-model="addForm.remark" type="textarea" :rows="2" size="small" /></div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="addLoading" @click="handleAdd">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted } from 'vue';
import { useAssetsStore, type AssetRecord } from '@/store/fixed-asset';
import { exportAssetList, getAssetLogs, getCategoryTree, type AssetLogRecord } from '@/api/fixed-asset';
import { ElMessage, ElMessageBox } from 'element-plus';
import QRCode from 'qrcode';

const assetsStore = useAssetsStore();

const categoryTree = ref<{ major_name: string; major_code: string; children: { sub_name: string; sub_code: string }[] }[]>([]);

async function loadCategories() {
  try {
    categoryTree.value = await getCategoryTree();
  } catch {
    console.error('加载分类树失败');
  }
}

const addSubOptions = ref<{ sub_name: string; sub_code: string }[]>([]);
const editSubOptions = ref<{ sub_name: string; sub_code: string }[]>([]);

function onAddMajorChange(code: string) {
  addSubOptions.value = categoryTree.value.find(m => m.major_code === code)?.children || [];
  addForm.value.categoryLv2Code = '';
  addForm.value.categoryLv1Name = categoryTree.value.find(m => m.major_code === code)?.major_name || '';
}
function onEditMajorChange(code: string) {
  editSubOptions.value = categoryTree.value.find(m => m.major_code === code)?.children || [];
  if (editForm.value) {
    editForm.value.categoryLv2Code = '';
    editForm.value.categoryLv1Name = categoryTree.value.find(m => m.major_code === code)?.major_name || '';
  }
}
function onMajorFilterChange(code: string | undefined) {
  filters.value.categoryLv1Code = code || '';
}

const filters = ref({
  keyword: '',
  category: '',
  categoryLv1Code: '',
  department: '',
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
const exportLoading = ref(false);
const importLoading = ref(false);
const importFileRef = ref<HTMLInputElement | null>(null);
const qrCanvasRef = ref<HTMLCanvasElement | null>(null);
const logVisible = ref(false);
const logLoading = ref(false);
const logList = ref<AssetLogRecord[]>([]);
  const addVisible = ref(false);
  const addLoading = ref(false);
  const addForm = ref<Partial<AssetRecord>>({
    name: '', category: '', categoryLv1Name: '', categoryLv1Code: '', categoryLv2Name: '', categoryLv2Code: '', model: '', unit: '', quantity: 1, economicUse: '', status: '使用中',
    company: '', purchasePrice: 0, inputTax: 0, currency: '', changeMethod: '', supplier: '',
    purchaser: '', paymentNo: '', purchaseTime: '', useDate: '', bookAmount: 0, serviceLife: 0,
    impairmentProvision: 0, salvageRate: 5, voucherNo: '',
    department: '', manager: '', user: '', location: '', remark: '',
  });
  const selectedRows = ref<AssetRecord[]>([]);
  const batchDeleteLoading = ref(false);

async function handleExport() {
  exportLoading.value = true;
  try {
    const blob = await exportAssetList({
      keyword: filters.value.keyword,
      category: filters.value.category,
      department: filters.value.department,
      user: filters.value.user,
      status: filters.value.status,
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '固定资产数据.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    ElMessage.success('导出成功');
  } catch (e) {
    ElMessage.error('导出失败');
    console.error(e);
  } finally {
    exportLoading.value = false;
  }
}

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
    categoryLv1Code: filters.value.categoryLv1Code,
    department: filters.value.department,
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
  filters.value.categoryLv1Code = '';
  filters.value.department = '';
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

async function generateQr(row: AssetRecord) {
  selectedAsset.value = row;
  qrVisible.value = true;
  await nextTick();
  if (qrCanvasRef.value) {
    const url = `${import.meta.env.VITE_QR_BASE_URL}/#/mobile/fixed-asset/scan-result/${row.id}`;
    QRCode.toCanvas(qrCanvasRef.value, url, { width: 180, margin: 2 }, (err) => {
      if (err) console.error('QR生成失败:', err);
    });
  }
}

function showEdit(row: AssetRecord) {
  editForm.value = { ...row, salvageRate: row.salvageRate * 100 };
  if (row.categoryLv1Code) {
    editSubOptions.value = categoryTree.value.find(m => m.major_code === row.categoryLv1Code)?.children || [];
  }
  editVisible.value = true;
}

async function handleDelete(row: AssetRecord) {
  try {
    await ElMessageBox.confirm(
      `确定要删除资产「${row.name}」（${row.code}）吗？删除后将移入回收站，可在回收站恢复。`,
      '删除确认',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    );
    await assetsStore.removeAsset(row.id);
    ElMessage.success('删除成功，资产已移入回收站');
    loadData();
  } catch {
    // 取消或失败都不处理
  }
}

function handleSelectionChange(rows: AssetRecord[]) {
  selectedRows.value = rows;
}

async function handleBatchDelete() {
  if (selectedRows.value.length === 0) return;
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedRows.value.length} 项资产吗？删除后将移入回收站，可在回收站恢复。`,
      '批量删除确认',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
    );
    batchDeleteLoading.value = true;
    const ids = selectedRows.value.map(r => r.id);
    await assetsStore.batchDeleteAsset(ids);
    selectedRows.value = [];
    ElMessage.success('批量删除成功，资产已移入回收站');
    loadData();
  } catch {
    // 取消或失败都不处理
  } finally {
    batchDeleteLoading.value = false;
  }
}

async function handleEdit() {
  if (!editForm.value) return;
  editLoading.value = true;
  try {
    const f = editForm.value;
    const lv2 = editSubOptions.value.find(s => s.sub_code === f.categoryLv2Code);
    if (lv2) f.categoryLv2Name = lv2.sub_name;
    await assetsStore.updateAsset(f.id, {
      category: f.category,
      categoryLv1Name: f.categoryLv1Name,
      categoryLv1Code: f.categoryLv1Code,
      categoryLv2Name: f.categoryLv2Name,
      categoryLv2Code: f.categoryLv2Code,
      model: f.model,
      unit: f.unit,
      quantity: f.quantity,
      economicUse: f.economicUse,
      status: f.status,
      remark: f.remark,
      company: f.company,
      department: f.department,
      manager: f.manager,
      user: f.user,
      location: f.location,
      purchasePrice: f.purchasePrice,
      inputTax: f.inputTax,
      currency: f.currency,
      changeMethod: f.changeMethod,
      supplier: f.supplier,
      purchaser: f.purchaser,
      paymentNo: f.paymentNo,
      purchaseTime: f.purchaseTime,
      useDate: f.useDate,
      bookAmount: f.bookAmount,
      serviceLife: f.serviceLife,
      impairmentProvision: f.impairmentProvision,
      salvageRate: f.salvageRate / 100,
      voucherNo: f.voucherNo,
    });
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

function showAdd() {
  addForm.value = {
    name: '', category: '', categoryLv1Name: '', categoryLv1Code: '', categoryLv2Name: '', categoryLv2Code: '', model: '', unit: '', quantity: 1, economicUse: '', status: '使用中',
    company: '', purchasePrice: 0, inputTax: 0, currency: '', changeMethod: '', supplier: '',
    purchaser: '', paymentNo: '', purchaseTime: '', useDate: '', bookAmount: 0, serviceLife: 0,
    impairmentProvision: 0, salvageRate: 5, voucherNo: '',
    department: '', manager: '', user: '', location: '', remark: '',
  }
  addSubOptions.value = []
  addVisible.value = true
}

async function handleAdd() {
  if (!addForm.value.name?.trim()) { ElMessage.warning('请输入资产名称'); return }
  const lv2 = addSubOptions.value.find(s => s.sub_code === addForm.value.categoryLv2Code);
  addForm.value.categoryLv2Name = lv2?.sub_name || '';
  addLoading.value = true
  try {
    const form = { ...addForm.value, salvageRate: (addForm.value.salvageRate ?? 5) / 100 }
    await assetsStore.addAsset(form)
    ElMessage.success('新增成功')
    addVisible.value = false
    loadData()
  } catch {
    ElMessage.error('新增失败')
  } finally {
    addLoading.value = false
  }
}

const logActionLabel = (t: string) => ({ create: '新增', modify: '修改', delete: '删除' })[t] || t
const logActionTag = (t: string) => ({ create: 'success', modify: 'warning', delete: 'danger' })[t] || 'info'
const logActionColor = (t: string) => ({ create: '#22c55e', modify: '#f59e0b', delete: '#ef4444' })[t] || '#94a3b8'

const formatTime = (d: string) => {
  if (!d || d.startsWith('0001')) return '-'
  return d.replace('T', ' ').substring(0, 16)
}

async function showLogs(row: AssetRecord) {
  logVisible.value = true
  logLoading.value = true
  logList.value = []
  try {
    logList.value = await getAssetLogs(row.id)
  } catch {
    // ignore
  } finally {
    logLoading.value = false
  }
}

onMounted(() => {
  loadCategories();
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

.batch-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  margin-bottom: 12px;
  background: #fff3f3;
  border: 1px solid #fca5a5;
  border-radius: 6px;
  font-size: 13px;
  color: #991b1b;
}

.batch-bar .batch-info {
  flex: 1;
}

.batch-bar .batch-info strong {
  font-size: 15px;
  margin: 0 4px;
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
  font-size: 13px;
  color: #1890ff;
  border-left: 3px solid #1890ff;
  padding-left: 8px;
  margin-bottom: 8px;
  font-weight: 600;
}

.detail-section {
  margin-bottom: 8px;
}

.detail-section:last-child {
  margin-bottom: 0;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  background: #f8fafc;
  padding: 12px;
  border-radius: 8px;
}

.detail-grid .item {
  font-size: 13px;
  color: #334155;
  display: flex;
  align-items: center;
  gap: 4px;
}

.detail-grid .label {
  color: #64748b;
  width: 75px;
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
  padding: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-tip {
  font-size: 11px;
  color: #94a3b8;
  margin-top: -8px;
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

.section-sub {
  font-size: 11px;
  font-weight: 400;
  color: #94a3b8;
}

.auto-calc {
  color: #94a3b8;
  font-size: 13px;
}

.edit-form .detail-grid .item .el-input-number,
.edit-form .detail-grid .item .el-input,
.edit-form .detail-grid .item .el-select,
.edit-form .detail-grid .item .el-date-editor {
  width: 100% !important;
  flex-shrink: 1;
}

.log-timeline { padding: 8px 0; max-height: 400px; overflow-y: auto; }
.log-item { display: flex; gap: 12px; padding: 12px 0; border-left: 2px solid #e2e8f0; margin-left: 6px; padding-left: 20px; position: relative; }
.log-item:last-child { border-left-color: transparent; }
.log-dot { position: absolute; left: -7px; top: 16px; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 0 1px #e2e8f0; }
.log-body { flex: 1; }
.log-header { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.log-time { font-size: 11px; color: #94a3b8; }
.log-content { font-size: 13px; color: #334155; margin: 2px 0; }
.log-operator { font-size: 11px; color: #94a3b8; }
</style>