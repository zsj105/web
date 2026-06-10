<template>
  <div class="detail-container animate-slide-up">
    <div v-if="!assetId" class="assets-list-view">
      <div class="list-summary">
        <span>加载中...</span>
        <span>共 {{ myAssets.length }} 件资产</span>
      </div>

      <div v-if="myAssets.length === 0 && !assetsStore.loading" class="empty-state">
        <p>未找到名下资产</p>
      </div>

      <div class="cards-list">
        <div v-for="item in myAssets" :key="item.id" class="asset-item-card glass-panel" @click="viewSingle(item.id)">
          <div class="card-title">
            <span class="icon">💻</span>
            <h5>{{ item.name }}</h5>
            <van-tag type="primary">{{ item.status }}</van-tag>
          </div>
          <div class="card-desc">
            <p>编码: {{ item.code }}</p>
            <p>型号: {{ item.model }}</p>
            <p>存放地: {{ item.location }}</p>
            <div class="price-row">
              <span class="price-lbl">入账净值:</span>
              <span class="price-val">¥{{ item.netAmount }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="single-asset-view glass-panel">
      <van-nav-bar left-arrow title="资产详情" @click-left="backToList" />

      <div v-if="singleAsset" class="single-card-body">
        <div class="hero-block">
          <div class="hero-icon">🖥️</div>
          <h3>{{ singleAsset.name }}</h3>
          <p class="code-badge">{{ singleAsset.code }}</p>
        </div>

        <van-cell-group inset class="info-group">
          <van-cell title="资产类别" :value="singleAsset.category" />
          <van-cell title="规格型号" :label="singleAsset.model" />
          <van-cell title="存放地点" :value="singleAsset.location" />
          <van-cell title="使用人" :value="singleAsset.user" />
          <van-cell title="使用寿命 (月)" :value="singleAsset.serviceLife" />
          <van-cell title="剩余寿命 (月)" :value="singleAsset.remainingLife" />
          <van-cell title="购置价格" :value="'¥' + singleAsset.purchasePrice" />
          <van-cell title="累计折旧" :value="'¥' + singleAsset.accumulatedDepreciation" />
          <van-cell title="期末净值" :value="'¥' + singleAsset.netAmount" />
          <van-cell title="最新备注" :label="singleAsset.remark || '无'" />
        </van-cell-group>
      </div>

      <div v-else-if="loadingDetail" class="empty-state">
        <p>加载中...</p>
      </div>

      <div v-else class="empty-state">
        <p>未找到该资产的详细履历</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAssetsStore, type AssetRecord } from '@/store/fixed-asset';

const route = useRoute();
const assetsStore = useAssetsStore();

const assetId = ref<number | null>(route.params.id ? Number(route.params.id) : null);
const loadingDetail = ref(false);
const detailAsset = ref<AssetRecord | null>(null);
const allAssets = ref<AssetRecord[]>([]);

const myAssets = computed(() => {
  return allAssets.value.filter(item => item.user === '童云辉');
});

const singleAsset = computed(() => {
  if (assetId.value && detailAsset.value?.id === assetId.value) {
    return detailAsset.value;
  }
  return allAssets.value.find(item => item.id === assetId.value) || null;
});

async function loadAllAssets() {
  try {
    const result = await (await import('@/api/fixed-asset')).getAssetList({ size: 1000 });
    allAssets.value = result.list;
  } catch (e) {
    console.error('获取资产列表失败:', e);
  }
}

async function loadDetail(id: number) {
  loadingDetail.value = true;
  try {
    detailAsset.value = await assetsStore.fetchDetail(id);
  } catch (e) {
    console.error('获取资产详情失败:', e);
  } finally {
    loadingDetail.value = false;
  }
}

function viewSingle(id: number) {
  assetId.value = id;
  loadDetail(id);
}

function backToList() {
  assetId.value = null;
  detailAsset.value = null;
}

watch(
  () => route.params.id,
  (newId) => {
    assetId.value = newId ? Number(newId) : null;
    if (assetId.value) {
      loadDetail(assetId.value);
    }
  }
);

onMounted(() => {
  loadAllAssets();
  if (assetId.value) {
    loadDetail(assetId.value);
  }
});
</script>

<style scoped>
.detail-container {
  padding: 16px;
  height: 100%;
}

.list-summary {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #64748b;
  margin-bottom: 12px;
  padding: 0 4px;
}

.cards-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.asset-item-card {
  background: #fff;
  padding: 16px;
  border-radius: var(--radius-md);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.02);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.card-title h5 {
  font-size: 14px;
  color: #1e293b;
  font-weight: 600;
  flex: 1;
}

.card-desc p {
  font-size: 12px;
  color: #64748b;
  margin-top: 4px;
}

.price-row {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed #f1f5f9;
  font-size: 12px;
}

.price-lbl { color: #64748b; }
.price-val { color: var(--qy-primary); font-weight: bold; }

.single-asset-view {
  background: #fff;
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
}

.single-card-body {
  padding: 20px 0;
}

.hero-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}

.hero-icon {
  font-size: 40px;
  background: rgba(24, 144, 255, 0.08);
  padding: 12px;
  border-radius: 50%;
  margin-bottom: 10px;
}

.hero-block h3 {
  font-size: 16px;
  color: #1e293b;
  font-weight: 600;
}

.code-badge {
  font-size: 11px;
  background: #f1f5f9;
  color: #64748b;
  padding: 2px 8px;
  border-radius: 20px;
  margin-top: 6px;
}

.info-group {
  margin-top: 10px;
}

:deep(.van-cell) {
  font-size: 13px;
}

.empty-state {
  padding: 40px;
  text-align: center;
  color: #94a3b8;
}
</style>