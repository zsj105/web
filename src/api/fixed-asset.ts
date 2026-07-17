import request from './request';

/** 后端返回的snake_case字段 => 前端使用的camelCase映射 */
export interface AssetRecord {
  id: number;
  company: string;
  code: string;
  name: string;
  category: string;
  categoryLv1Name?: string;
  categoryLv1Code?: string;
  categoryLv2Name?: string;
  categoryLv2Code?: string;
  qrCode?: string;
  model: string;
  unit: string;
  quantity: number;
  purchasePrice: number;
  inputTax: number;
  currency: string;
  changeMethod: string;
  supplier: string;
  purchaseTime: string;
  purchaser: string;
  paymentNo: string;
  useDate: string;
  department: string;
  manager: string;
  user: string;
  economicUse: string;
  status: string;
  location: string;
  remark: string;
  bookAmount: number;
  serviceLife: number;
  remainingLife: number;
  accumulatedDepreciation: number;
  impairmentProvision: number;
  salvageRate: number;
  estimatedSalvageValue: number;
  netAmount: number;
  voucherNo: string;
  createTime?: string;
  createId?: string;
  createName?: string;
  updateTime?: string;
  deleteTime?: string;
}

/** 后端snake_case原始字段接口 */
interface RawAsset {
  id: number;
  company: string;
  code: string;
  name: string;
  category: string;
  category_lv1_name?: string;
  category_lv1_code?: string;
  category_lv2_name?: string;
  category_lv2_code?: string;
  qr_code?: string;
  model: string;
  unit: string;
  quantity: number;
  purchase_price: number;
  input_tax: number;
  currency: string;
  change_method: string;
  supplier: string;
  purchase_time: string | null;
  purchaser: string;
  payment_no: string;
  use_date: string | null;
  department: string;
  manager: string;
  user: string;
  economic_use: string;
  status: string;
  location: string;
  remark: string;
  book_amount: number;
  service_life: number;
  remaining_life: number;
  accumulated_depreciation: number;
  impairment_provision: number;
  salvage_rate: number;
  estimated_salvage_value: number;
  net_amount: number;
  voucher_no: string;
  create_time?: string;
  create_id?: string;
  create_name?: string;
  update_time?: string;
  delete_time?: string;
}

/** 看板数据接口 */
export interface DashboardData {
  totalCount: number;
  totalAmount: number;
  inUseCount: number;
  idleCount: number;
  departmentStats: { department: string; count: number; amount: number }[];
  todoList: { type: string; count: number; title: string; time: string }[];
}

/** snake_case → camelCase 转换 */
function toCamelCase(raw: RawAsset): AssetRecord {
  return {
    id: raw.id,
    company: raw.company,
    code: raw.code,
    name: raw.name,
    category: raw.category,
    categoryLv1Name: raw.category_lv1_name,
    categoryLv1Code: raw.category_lv1_code,
    categoryLv2Name: raw.category_lv2_name,
    categoryLv2Code: raw.category_lv2_code,
    qrCode: raw.qr_code,
    model: raw.model,
    unit: raw.unit,
    quantity: raw.quantity,
    purchasePrice: raw.purchase_price,
    inputTax: raw.input_tax,
    currency: raw.currency,
    changeMethod: raw.change_method,
    supplier: raw.supplier,
    purchaseTime: raw.purchase_time || '',
    purchaser: raw.purchaser,
    paymentNo: raw.payment_no,
    useDate: raw.use_date || '',
    department: raw.department,
    manager: raw.manager,
    user: raw.user,
    economicUse: raw.economic_use,
    status: raw.status,
    location: raw.location,
    remark: raw.remark,
    bookAmount: raw.book_amount,
    serviceLife: raw.service_life,
    remainingLife: raw.remaining_life,
    accumulatedDepreciation: raw.accumulated_depreciation,
    impairmentProvision: raw.impairment_provision,
    salvageRate: raw.salvage_rate,
    estimatedSalvageValue: raw.estimated_salvage_value,
    netAmount: raw.net_amount,
    voucherNo: raw.voucher_no,
    createTime: raw.create_time,
    createId: raw.create_id,
    createName: raw.create_name,
    updateTime: raw.update_time,
    deleteTime: raw.delete_time,
  };
}

/** camelCase → snake_case 转换（用于新增/修改请求） */
function toSnakeCase(asset: Partial<AssetRecord>): Record<string, unknown> {
  const map: Record<string, string> = {
    company: 'company',
    code: 'code',
    name: 'name',
    category: 'category',
    categoryLv1Name: 'category_lv1_name',
    categoryLv1Code: 'category_lv1_code',
    categoryLv2Name: 'category_lv2_name',
    categoryLv2Code: 'category_lv2_code',
    model: 'model',
    unit: 'unit',
    quantity: 'quantity',
    purchasePrice: 'purchase_price',
    inputTax: 'input_tax',
    currency: 'currency',
    changeMethod: 'change_method',
    supplier: 'supplier',
    purchaseTime: 'purchase_time',
    purchaser: 'purchaser',
    paymentNo: 'payment_no',
    useDate: 'use_date',
    department: 'department',
    manager: 'manager',
    user: 'user',
    economicUse: 'economic_use',
    status: 'status',
    location: 'location',
    remark: 'remark',
    bookAmount: 'book_amount',
    serviceLife: 'service_life',
    remainingLife: 'remaining_life',
    accumulatedDepreciation: 'accumulated_depreciation',
    impairmentProvision: 'impairment_provision',
    salvageRate: 'salvage_rate',
    estimatedSalvageValue: 'estimated_salvage_value',
    netAmount: 'net_amount',
    voucherNo: 'voucher_no',
  };
  const result: Record<string, unknown> = {};
  for (const [camel, snake] of Object.entries(map)) {
    if (camel in asset) {
      result[snake] = (asset as Record<string, unknown>)[camel];
    }
  }
  return result;
}

/** 获取看板数据 */
export async function getDashboard(): Promise<DashboardData> {
  const res = await request.get('/FixedAsset/dashboard') as { code: number; data: DashboardData };
  return res.data;
}

/** 获取资产分类树（级联选择器用） */
export async function getCategoryTree(): Promise<{
  major_name: string;
  major_code: string;
  children: { sub_name: string; sub_code: string }[];
}[]> {
  const res = await request.get('/FixedAsset/categories') as {
    code: number;
    data: { major_name: string; major_code: string; children: { sub_name: string; sub_code: string }[] }[];
  };
  return res.data || [];
}

/** 获取资产列表（分页+搜索） */
export async function getAssetList(params: {
  page?: number;
  size?: number;
  keyword?: string;
  category?: string;
  categoryLv1Code?: string;
  department?: string;
  user?: string;
  status?: string;
}): Promise<{ list: AssetRecord[]; total: number; pageCount: number }> {
  const cleanParams: Record<string, string> = {};
  if (params.keyword) cleanParams.keyword = params.keyword;
  if (params.category) cleanParams.category = params.category;
  if (params.categoryLv1Code) cleanParams.category_lv1_code = params.categoryLv1Code;
  if (params.department) cleanParams.department = params.department;
  if (params.user) cleanParams.user = params.user;
  if (params.status) cleanParams.status = params.status;

  const res = await request.get('/FixedAsset/list', {
    params: { ...cleanParams, page: params.page || 1, size: params.size || 20 },
  }) as { code: number; data: RawAsset[]; total: number; page_count: number };

  return {
    list: (res.data || []).map(toCamelCase),
    total: res.total || 0,
    pageCount: res.page_count || 1,
  };
}

/** 获取单个资产详情 */
export async function getAssetDetail(id: number): Promise<AssetRecord> {
  const res = await request.get(`/FixedAsset/detail/${id}`) as { code: number; data: RawAsset };
  return toCamelCase(res.data);
}

/** 新增资产 */
export function addAsset(data: Partial<AssetRecord>): Promise<{ id: number }> {
  return request.post('/FixedAsset/create', toSnakeCase(data));
}

/** 修改资产 */
export function updateAsset(id: number, data: Partial<AssetRecord>): Promise<void> {
  return request.put('/FixedAsset/update', { id, ...toSnakeCase(data) });
}

/** 删除资产 */
export function deleteAsset(id: number): Promise<void> {
  return request.delete(`/FixedAsset/delete/${id}`);
}

/** 批量删除资产 */
export function batchDeleteAssets(ids: number[]): Promise<void> {
  return request.post('/FixedAsset/delete/batch', ids);
}

/** 获取回收站列表 */
export async function getRecycleBin(params: {
  page?: number;
  size?: number;
  keyword?: string;
}): Promise<{ list: AssetRecord[]; total: number; pageCount: number }> {
  const cleanParams: Record<string, string> = {};
  if (params.keyword) cleanParams.keyword = params.keyword;
  const res = await request.get('/FixedAsset/recycle-bin', {
    params: { ...cleanParams, page: params.page || 1, size: params.size || 20 },
  }) as { code: number; data: RawAsset[]; total: number; page_count: number };
  return {
    list: (res.data || []).map(toCamelCase),
    total: res.total || 0,
    pageCount: res.page_count || 1,
  };
}

/** 恢复单个资产 */
export function restoreAsset(id: number): Promise<void> {
  return request.put(`/FixedAsset/restore/${id}`);
}

/** 批量恢复资产 */
export function restoreBatch(ids: number[]): Promise<void> {
  return request.put('/FixedAsset/restore/batch', ids);
}

/** 永久删除单个资产 */
export function permanentDelete(id: number): Promise<void> {
  return request.delete(`/FixedAsset/delete/permanent/${id}`);
}

/** 批量永久删除资产 */
export function permanentDeleteBatch(ids: number[]): Promise<void> {
  return request.delete('/FixedAsset/delete/permanent/batch', { data: ids });
}

/** 导出固定资产 Excel */
export async function exportAssetList(params: {
  keyword?: string;
  category?: string;
  department?: string;
  user?: string;
  status?: string;
}): Promise<Blob> {
  const cleanParams: Record<string, string> = {};
  if (params.keyword) cleanParams.keyword = params.keyword;
  if (params.category) cleanParams.category = params.category;
  if (params.department) cleanParams.department = params.department;
  if (params.user) cleanParams.user = params.user;
  if (params.status) cleanParams.status = params.status;

  const res = await request.get('/FixedAsset/export', {
    params: cleanParams,
    responseType: 'blob',
  });
  return res as unknown as Blob;
}

/** 操作日志记录 */
export interface AssetLogRecord {
  id: number;
  asset_id: number;
  action_type: string;
  content: string;
  create_time: string;
  create_id: string;
  create_name: string;
}

/** 获取资产操作日志 */
export async function getAssetLogs(assetId: number): Promise<AssetLogRecord[]> {
  const res = await request.get(`/FixedAsset/logs/${assetId}`) as { data: AssetLogRecord[] };
  return res.data || [];
}

/** 上传Excel直接导入 */
export async function uploadExcel(file: File): Promise<{ count: number; skipped: number }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await request.post('/FixedAsset/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  }) as { count: number; skipped: number };
  return { count: res.count ?? 0, skipped: res.skipped ?? 0 };
}