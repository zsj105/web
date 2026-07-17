import request from './request';

export interface QrCodeRecord {
  id: number;
  code: string;
  status: string;
  batchNo?: string;
  createTime: string;
  bindTime?: string;
  createId?: number;
  createName?: string;
}

interface RawQrCode {
  id: number;
  code: string;
  status: string;
  batch_no?: string;
  create_time: string;
  bind_time?: string;
  create_id?: number;
  create_name?: string;
}

function toCamelCase(raw: RawQrCode): QrCodeRecord {
  return {
    id: raw.id,
    code: raw.code,
    status: raw.status,
    batchNo: raw.batch_no,
    createTime: raw.create_time,
    bindTime: raw.bind_time,
    createId: raw.create_id,
    createName: raw.create_name,
  };
}

export interface GenerateQrCodeRequest {
  count: number;
  major_code: string;
  sub_code: string;
}

export interface GenerateQrCodeResult {
  id: number;
  code: string;
  batch_no: string;
  create_time: string;
}

export async function generateQrCodes(data: GenerateQrCodeRequest): Promise<GenerateQrCodeResult[]> {
  const res = await request.post('/FixedAsset/qrcode/generate-batch', data) as { code: number; data: GenerateQrCodeResult[] };
  return res.data || [];
}

export async function getQrCodeList(params: {
  status?: string;
  code?: string;
  batch_no?: string;
  page?: number;
  size?: number;
}): Promise<{ list: QrCodeRecord[]; total: number; pageCount: number }> {
  const res = await request.get('/FixedAsset/qrcode/list', { params }) as {
    code: number; data: RawQrCode[]; total: number; page_count: number;
  };
  return {
    list: (res.data || []).map(toCamelCase),
    total: res.total || 0,
    pageCount: res.page_count || 1,
  };
}

export async function getQrCodeDetail(id: number): Promise<{ qr: QrCodeRecord; asset?: any }> {
  const res = await request.get(`/FixedAsset/qrcode/${id}`) as { code: number; data: { qr: RawQrCode; asset?: any } };
  return {
    qr: toCamelCase(res.data.qr),
    asset: res.data.asset,
  };
}

export async function getScanDetail(code: string): Promise<{
  bound: boolean;
  data: { qr: QrCodeRecord; asset?: any } | null;
}> {
  const res = await request.get(`/FixedAsset/scan-detail/${encodeURIComponent(code)}`) as {
    code: number; bound: boolean; data: { qr: RawQrCode; asset?: any } | null;
  };
  if (!res.data) return { bound: false, data: null };
  return {
    bound: res.bound,
    data: {
      qr: toCamelCase(res.data.qr),
      asset: res.data.asset,
    },
  };
}

export async function createAssetFromScan(data: Record<string, any>): Promise<{ asset_id: number }> {
  const res = await request.post('/FixedAsset/create-from-scan', data) as { code: number; data: { asset_id: number } };
  return res.data;
}
