import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { QrCodeRecord } from '@/api/qr-code';
import * as qrCodeApi from '@/api/qr-code';

export const useQrCodeStore = defineStore('qrCode', () => {
  const list = ref<QrCodeRecord[]>([]);
  const total = ref(0);
  const pageCount = ref(1);
  const loading = ref(false);

  async function fetchList(params?: {
    status?: string;
    code?: string;
    batch_no?: string;
    page?: number;
    size?: number;
  }) {
    loading.value = true;
    try {
      const result = await qrCodeApi.getQrCodeList(params || {});
      list.value = result.list;
      total.value = result.total;
      pageCount.value = result.pageCount;
    } catch (e) {
      console.error('获取二维码列表失败:', e);
      list.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function generateCodes(data: { count: number; major_code: string; sub_code: string }) {
    return await qrCodeApi.generateQrCodes(data);
  }

  return {
    list,
    total,
    pageCount,
    loading,
    fetchList,
    generateCodes,
  };
});
