import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AssetRecord, DashboardData } from '@/api/fixed-asset';
import * as assetsApi from '@/api/fixed-asset';

export type { AssetRecord };

export const useAssetsStore = defineStore('assets', () => {
  const assetsList = ref<AssetRecord[]>([]);
  const total = ref(0);
  const pageCount = ref(1);
  const loading = ref(false);
  const dashboard = ref<DashboardData | null>(null);
  const dashboardLoading = ref(false);

  async function fetchList(params?: {
    page?: number;
    size?: number;
    keyword?: string;
    category?: string;
    user?: string;
    status?: string;
  }) {
    loading.value = true;
    try {
      const result = await assetsApi.getAssetList(params || {});
      assetsList.value = result.list;
      total.value = result.total;
      pageCount.value = result.pageCount;
    } catch (e) {
      console.error('获取资产列表失败:', e);
      assetsList.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function fetchDetail(id: number): Promise<AssetRecord | null> {
    try {
      return await assetsApi.getAssetDetail(id);
    } catch (e) {
      console.error('获取资产详情失败:', e);
      return null;
    }
  }

  async function fetchDashboard() {
    dashboardLoading.value = true;
    try {
      dashboard.value = await assetsApi.getDashboard();
    } catch (e) {
      console.error('获取看板数据失败:', e);
    } finally {
      dashboardLoading.value = false;
    }
  }

  async function addAsset(data: Partial<AssetRecord>) {
    const result = await assetsApi.addAsset(data);
    return result;
  }

  async function updateAsset(id: number, data: Partial<AssetRecord>) {
    await assetsApi.updateAsset(id, data);
  }

  async function removeAsset(id: number) {
    await assetsApi.deleteAsset(id);
  }

  async function uploadExcel(file: File) {
    return await assetsApi.uploadExcel(file);
  }

  return {
    assetsList,
    total,
    pageCount,
    loading,
    dashboard,
    dashboardLoading,
    fetchList,
    fetchDetail,
    fetchDashboard,
    addAsset,
    updateAsset,
    removeAsset,
    uploadExcel,
  };
});