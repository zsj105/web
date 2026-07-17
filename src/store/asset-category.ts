import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AssetCategoryRecord } from '@/api/asset-category';
import * as categoryApi from '@/api/asset-category';

export const useCategoryStore = defineStore('assetCategory', () => {
  const list = ref<AssetCategoryRecord[]>([]);
  const total = ref(0);
  const pageCount = ref(1);
  const loading = ref(false);

  async function fetchList(params?: {
    page?: number;
    size?: number;
    major_name?: string;
    sub_name?: string;
  }) {
    loading.value = true;
    try {
      const result = await categoryApi.getCategoryList(params || {});
      list.value = result.list;
      total.value = result.total;
      pageCount.value = result.pageCount;
    } catch (e) {
      console.error('获取分类列表失败:', e);
      list.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function addCategory(data: Partial<AssetCategoryRecord>) {
    await categoryApi.addCategory(data);
  }

  async function updateCategory(data: Partial<AssetCategoryRecord>) {
    await categoryApi.updateCategory(data);
  }

  async function removeCategory(id: number) {
    await categoryApi.deleteCategory(id);
  }

  return {
    list,
    total,
    pageCount,
    loading,
    fetchList,
    addCategory,
    updateCategory,
    removeCategory,
  };
});
