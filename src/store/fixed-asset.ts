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

  const recycleList = ref<AssetRecord[]>([]);
  const recycleTotal = ref(0);
  const recyclePageCount = ref(1);
  const recycleLoading = ref(false);

  async function fetchList(params?: {
    page?: number;
    size?: number;
    keyword?: string;
    category?: string;
    categoryLv1Code?: string;
    department?: string;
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

  async function batchDeleteAsset(ids: number[]) {
    await assetsApi.batchDeleteAssets(ids);
  }

  async function uploadExcel(file: File) {
    return await assetsApi.uploadExcel(file);
  }

  async function fetchRecycleBin(params?: { page?: number; size?: number; keyword?: string }) {
    recycleLoading.value = true;
    try {
      const result = await assetsApi.getRecycleBin(params || {});
      recycleList.value = result.list;
      recycleTotal.value = result.total;
      recyclePageCount.value = result.pageCount;
    } catch (e) {
      console.error('获取回收站列表失败:', e);
      recycleList.value = [];
    } finally {
      recycleLoading.value = false;
    }
  }

  async function restoreAsset(id: number) {
    await assetsApi.restoreAsset(id);
  }

  async function restoreBatch(ids: number[]) {
    await assetsApi.restoreBatch(ids);
  }

  async function permanentDelete(id: number) {
    await assetsApi.permanentDelete(id);
  }

  async function permanentDeleteBatch(ids: number[]) {
    await assetsApi.permanentDeleteBatch(ids);
  }

  return {
    assetsList,
    total,
    pageCount,
    loading,
    dashboard,
    dashboardLoading,
    recycleList,
    recycleTotal,
    recyclePageCount,
    recycleLoading,
    fetchList,
    fetchDetail,
    fetchDashboard,
    addAsset,
    updateAsset,
    removeAsset,
    batchDeleteAsset,
    uploadExcel,
    fetchRecycleBin,
    restoreAsset,
    restoreBatch,
    permanentDelete,
    permanentDeleteBatch,
  };
});