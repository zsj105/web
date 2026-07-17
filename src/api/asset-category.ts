import request from './request';

export interface AssetCategoryRecord {
  id: number;
  parentId: number;
  majorName?: string;
  majorCode?: string;
  subName?: string;
  subCode?: string;
  createTime?: string;
}

interface RawAssetCategory {
  id: number;
  parent_id: number;
  major_name?: string;
  major_code?: string;
  sub_name?: string;
  sub_code?: string;
  create_time?: string;
}

export interface CategoryTreeNode {
  id: number;
  major_name: string;
  major_code: string;
  children: { id: number; sub_name: string; sub_code: string }[];
}

function toCamelCase(raw: RawAssetCategory): AssetCategoryRecord {
  return {
    id: raw.id,
    parentId: raw.parent_id,
    majorName: raw.major_name,
    majorCode: raw.major_code,
    subName: raw.sub_name,
    subCode: raw.sub_code,
    createTime: raw.create_time,
  };
}

function toSnakeCase(item: Partial<AssetCategoryRecord>): Record<string, unknown> {
  const map: Record<string, string> = {
    id: 'id',
    parentId: 'parent_id',
    majorName: 'major_name',
    majorCode: 'major_code',
    subName: 'sub_name',
    subCode: 'sub_code',
  };
  const result: Record<string, unknown> = {};
  for (const [camel, snake] of Object.entries(map)) {
    if (camel in item) {
      result[snake] = (item as Record<string, unknown>)[camel];
    }
  }
  return result;
}

export async function getCategoryList(params: {
  page?: number;
  size?: number;
  major_name?: string;
  sub_name?: string;
}): Promise<{ list: AssetCategoryRecord[]; total: number; pageCount: number }> {
  const cleanParams: Record<string, string> = {};
  if (params.major_name) cleanParams.major_name = params.major_name;
  if (params.sub_name) cleanParams.sub_name = params.sub_name;

  const res = await request.get('/FixedAsset/asset-category', {
    params: { ...cleanParams, page: params.page || 1, size: params.size || 20 },
  }) as { code: number; data: RawAssetCategory[]; total: number; page_count: number };

  return {
    list: (res.data || []).map(toCamelCase),
    total: res.total || 0,
    pageCount: res.page_count || 1,
  };
}

export async function getCategoryDetail(id: number): Promise<AssetCategoryRecord> {
  const res = await request.get(`/FixedAsset/asset-category/details?id=${id}`) as { code: number; data: RawAssetCategory };
  return toCamelCase(res.data);
}

export async function addCategory(data: Partial<AssetCategoryRecord>): Promise<void> {
  return request.post('/FixedAsset/asset-category', toSnakeCase(data));
}

export async function updateCategory(data: Partial<AssetCategoryRecord>): Promise<void> {
  return request.put('/FixedAsset/asset-category', toSnakeCase(data));
}

export async function deleteCategory(id: number): Promise<void> {
  return request.delete(`/FixedAsset/asset-category/${id}`);
}

export async function getCategoryTree(): Promise<CategoryTreeNode[]> {
  const res = await request.get('/FixedAsset/categories') as { code: number; data: CategoryTreeNode[] };
  return res.data || [];
}
