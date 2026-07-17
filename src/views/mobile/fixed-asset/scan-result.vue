<template>
  <div class="scan-page">
    <div v-if="pageLoading" class="loading-state">
      <van-loading size="32px">加载中...</van-loading>
    </div>

    <div v-else-if="pageError" class="error-state">
      <van-icon name="warning-o" size="48" color="#f59e0b" />
      <p>{{ pageError }}</p>
    </div>

    <!-- 已绑定 → 展示资产详情 -->
    <template v-else-if="asset && !isUnboundMode">
      <div class="hero">
        <div class="hero-bg"></div>
        <div class="hero-content">
          <div class="hero-icon">
            <van-icon name="scan" size="24" color="#fff" />
          </div>
          <h2 class="hero-title">{{ asset.name }}</h2>
          <div class="hero-meta">
            <span class="hero-code">{{ asset.code }}</span>
            <van-tag :type="statusType" size="medium" class="status-tag">{{ asset.status }}</van-tag>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title"><van-icon name="info-o" /> 基本属性</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">资产类别</span>
            <span class="info-value">{{ asset.category || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">规格型号</span>
            <span class="info-value">{{ asset.model || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">数量</span>
            <span class="info-value">{{ asset.quantity }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">存放地点</span>
            <span class="info-value">{{ asset.location || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">使用状态</span>
            <span class="info-value">
              <van-tag :type="statusType" round plain>{{ asset.status }}</van-tag>
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">计量单位</span>
            <span class="info-value">{{ asset.unit || '-' }}</span>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title"><van-icon name="location-o" /> 归属与责任</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">归属单位</span>
            <span class="info-value">{{ asset.company || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">使用部门</span>
            <span class="info-value">{{ asset.department || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">部门负责人</span>
            <span class="info-value">{{ asset.manager || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">使用人</span>
            <span class="info-value">{{ asset.user || '-' }}</span>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title"><van-icon name="gold-coin-o" /> 财务信息</div>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">购置价格</span>
            <span class="info-value">¥{{ asset.purchasePrice?.toFixed(2) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">入账金额</span>
            <span class="info-value">¥{{ asset.bookAmount?.toFixed(2) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">净值</span>
            <span class="info-value">¥{{ asset.netAmount?.toFixed(2) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">供应商</span>
            <span class="info-value">{{ asset.supplier || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">购置日期</span>
            <span class="info-value">{{ formatDate(asset.purchaseTime) }}</span>
          </div>
        </div>
      </div>

      <div v-if="asset.remark" class="section">
        <div class="section-title"><van-icon name="notes-o" /> 备注</div>
        <div class="remark-box">{{ asset.remark }}</div>
      </div>

      <div class="footer-tip">
        <van-icon name="scan" /> 扫码盘点 - 数据实时更新
      </div>
    </template>

    <!-- 未绑定 → 资产录入表单 -->
    <template v-else-if="isUnboundMode">
      <div class="hero">
        <div class="hero-bg"></div>
        <div class="hero-content">
          <div class="hero-icon">
            <van-icon name="plus" size="24" color="#fff" />
          </div>
          <h2 class="hero-title">录入资产信息</h2>
          <div class="hero-meta">
            <span class="hero-code">{{ qrCodeInfo?.code }}</span>
            <van-tag type="warning" size="medium">未绑定</van-tag>
          </div>
          <div v-if="bindForm.majorLabel" class="hero-category">{{ bindForm.majorLabel }}</div>
        </div>
      </div>

      <div class="section">
        <van-form @submit="handleBindSubmit">
          <van-field v-model="bindForm.name" name="name" label="资产名称" placeholder="请输入资产名称" :rules="[{ required: true, message: '请填写资产名称' }]" />
          <van-field v-model="bindForm.model" label="规格型号" placeholder="请输入规格型号" />
          <van-field v-model="bindForm.unit" label="计量单位" placeholder="如：台、个" />
          <van-field v-model.number="bindForm.quantity" label="数量" type="digit" placeholder="1" />
          <van-field v-model="bindForm.purchasePrice" label="购置价格" type="digit" placeholder="0.00">
            <template #extra>元</template>
          </van-field>
          <van-field v-model="bindForm.purchaseTime" label="购置日期" is-link readonly placeholder="请选择" @click="showDatePicker = true" />
          <van-field v-model="bindForm.department" label="使用部门" placeholder="请输入使用部门" />
          <van-field v-model="bindForm.user" label="使用人" placeholder="请输入使用人" />
          <van-field v-model="bindForm.location" label="存放地点" placeholder="请输入存放地点" />
          <div style="margin: 16px">
            <van-button round block type="primary" native-type="submit" :loading="bindLoading">提交绑定</van-button>
          </div>
        </van-form>
      </div>
    </template>

    <van-popup v-model:show="showDatePicker" position="bottom" round>
      <van-date-picker v-model="datePickerValue" title="选择购置日期" @confirm="onDateConfirm" @cancel="showDatePicker = false" :min-date="new Date(2000, 0, 1)" :max-date="new Date()" />
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { showToast, showSuccessToast, showFailToast } from 'vant';
import type { AssetRecord } from '@/api/fixed-asset';
import { getAssetDetail } from '@/api/fixed-asset';
import { getScanDetail, createAssetFromScan } from '@/api/qr-code';
import { getCategoryTree } from '@/api/asset-category';
import type { CategoryTreeNode } from '@/api/asset-category';

const route = useRoute();
const asset = ref<AssetRecord | null>(null);
const pageLoading = ref(true);
const pageError = ref('');
const isUnboundMode = ref(false);
const qrCodeInfo = ref<{ code: string } | null>(null);

const statusType = computed(() => {
  switch (asset.value?.status) {
    case '使用中': return 'success';
    case '闲置': return 'default';
    case '借出': return 'warning';
    case '维修中': return 'danger';
    case '已报废': return 'default';
    default: return 'default';
  }
});

function formatDate(d: string | null | undefined): string {
  if (!d) return '-';
  return d.split('T')[0];
}

const categoryTree = ref<CategoryTreeNode[]>([]);
const showDatePicker = ref(false);
const datePickerValue = ref([String(new Date().getFullYear()), String(new Date().getMonth() + 1), String(new Date().getDate())]);
const bindLoading = ref(false);

const bindForm = ref({
  name: '',
  model: '',
  unit: '',
  quantity: 1,
  purchasePrice: '',
  purchaseTime: '',
  department: '',
  user: '',
  location: '',
  majorLabel: '',
  major_code: '',
  major_name: '',
  sub_code: '',
  sub_name: '',
});

function onDateConfirm({ selectedValues }: any) {
  bindForm.value.purchaseTime = `${selectedValues[0]}-${String(selectedValues[1]).padStart(2, '0')}-${String(selectedValues[2]).padStart(2, '0')}`;
  showDatePicker.value = false;
}

async function handleBindSubmit() {
  bindLoading.value = true;
  try {
    const payload: Record<string, any> = {
      qr_code: qrCodeInfo.value?.code,
      name: bindForm.value.name,
      category: bindForm.value.sub_name,
      category_lv1_name: bindForm.value.major_name,
      category_lv1_code: bindForm.value.major_code,
      category_lv2_name: bindForm.value.sub_name,
      category_lv2_code: bindForm.value.sub_code,
      model: bindForm.value.model || '',
      unit: bindForm.value.unit || '',
      quantity: bindForm.value.quantity || 1,
      purchase_price: bindForm.value.purchasePrice ? Number(bindForm.value.purchasePrice) : 0,
      purchase_time: bindForm.value.purchaseTime || null,
      department: bindForm.value.department || '',
      user: bindForm.value.user || '',
      location: bindForm.value.location || '',
      status: '使用中',
    };
    const result = await createAssetFromScan(payload);
    showSuccessToast('绑定成功');
    asset.value = await getAssetDetail(result.asset_id);
    isUnboundMode.value = false;
  } catch (e: any) {
    showFailToast(e?.message || '绑定失败');
  } finally {
    bindLoading.value = false;
  }
}

onMounted(async () => {
  const param = route.params.id as string;

  if (/^\d+$/.test(param)) {
    const id = Number(param);
    try {
      asset.value = await getAssetDetail(id);
      if (!asset.value) pageError.value = '未找到该资产信息';
    } catch {
      pageError.value = '获取资产信息失败';
    } finally {
      pageLoading.value = false;
    }
    return;
  }

  try {
    categoryTree.value = await getCategoryTree();
    const result = await getScanDetail(param);
    if (!result.data) {
      pageError.value = '未找到该二维码';
    } else if (result.bound && result.data.asset) {
      asset.value = result.data.asset;
    } else {
      qrCodeInfo.value = result.data.qr;
      const parts = result.data.qr.code.split('-');
      if (parts.length >= 2) {
        const major = categoryTree.value.find(m => m.major_code === parts[0]);
        const sub = major?.children?.find(c => c.sub_code === parts[1]);
        if (major && sub) {
          bindForm.value.majorLabel = `${major.major_name} / ${sub.sub_name}`;
          bindForm.value.major_code = major.major_code;
          bindForm.value.major_name = major.major_name;
          bindForm.value.sub_code = sub.sub_code;
          bindForm.value.sub_name = sub.sub_name;
        }
      }
      isUnboundMode.value = true;
    }
  } catch {
    pageError.value = '获取信息失败';
  } finally {
    pageLoading.value = false;
  }
});
</script>

<style scoped>
.scan-page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 24px;
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  gap: 12px;
  color: #64748b;
  font-size: 14px;
}

.hero {
  position: relative;
  overflow: hidden;
  padding: 32px 20px 28px;
  text-align: center;
  color: #fff;
}

.hero-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #1890ff 0%, #096dd9 50%, #0050b3 100%);
  z-index: 0;
}

.hero-bg::after {
  content: '';
  position: absolute;
  bottom: -30px;
  left: -20%;
  width: 140%;
  height: 60px;
  background: #f5f7fa;
  border-radius: 50%;
}

.hero-content {
  position: relative;
  z-index: 1;
}

.hero-icon {
  width: 48px;
  height: 48px;
  margin: 0 auto 12px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);
}

.hero-title {
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 8px;
  letter-spacing: 0.5px;
}

.hero-meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.hero-code {
  font-size: 13px;
  background: rgba(255, 255, 255, 0.2);
  padding: 3px 10px;
  border-radius: 12px;
  font-family: monospace;
}

.hero-category {
  font-size: 13px;
  margin-top: 8px;
  opacity: 0.85;
}

.status-tag {
  vertical-align: middle;
}

.section {
  margin: 12px 16px 0;
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.section-title .van-icon {
  color: #1890ff;
  font-size: 16px;
}

.info-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
}

.info-label {
  color: #94a3b8;
  flex-shrink: 0;
}

.info-value {
  color: #1e293b;
  font-weight: 500;
  text-align: right;
  max-width: 60%;
  word-break: break-all;
}

.remark-box {
  font-size: 13px;
  color: #475569;
  line-height: 1.6;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 8px;
}

.footer-tip {
  text-align: center;
  font-size: 11px;
  color: #94a3b8;
  margin-top: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
</style>
