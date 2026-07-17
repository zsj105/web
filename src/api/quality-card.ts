import request from './request'

export function getUserRole(): Promise<any> {
  return request.get('/QualityCard/UserRole')
}

export function getApplyList(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/ApplyList', { params })
}

export function getApplyDetail(id: number): Promise<any> {
  return request.get(`/QualityCard/ApplyDetail/${id}`)
}

export function apply(data: any): Promise<any> {
  return request.post('/QualityCard/Apply', data)
}

export function confirm(data: any): Promise<any> {
  return request.post('/QualityCard/Confirm', data)
}

export function pollApprovals(): Promise<any> {
  return request.post('/QualityCard/PollApprovals')
}

export function getCLevelUsers(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/CLevelUsers', { params })
}

export function getSGLeaders(): Promise<any> {
  return request.get('/QualityCard/SGLeaders')
}

export function getSGUsers(): Promise<any> {
  return request.get('/QualityCard/SGUsers')
}

export function getAllUsers(): Promise<any> {
  return request.get('/QualityCard/AllUsers')
}

export function complaintSearch(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/ComplaintSearch', { params })
}

export function createComplaint(data: any): Promise<any> {
  return request.post('/QualityCard/CreateComplaint', data)
}

export function completeApply(data: any): Promise<any> {
  return request.post('/QualityCard/Complete', data)
}

export function createComplaintFromOrder(data: any): Promise<any> {
  return request.post('/QualityCard/CreateComplaintFromOrder', data)
}

export function queryOrder(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/QueryOrder', { params })
}

export function orderSearch(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/OrderSearch', { params })
}

export function checkDuplicateOrder(params: any): Promise<any> {
  return request.get('/QualityCard/CheckDuplicateOrder', { params })
}

export function updateFee(data: any): Promise<any> {
  return request.post('/QualityCard/UpdateFee', data)
}

export function deleteApply(data: any): Promise<any> {
  return request.post('/QualityCard/Delete', data)
}

export async function exportQualityCard(params: any): Promise<Blob> {
  const res = await request({
    url: '/QualityCard/Export',
    method: 'get',
    params,
    responseType: 'blob'
  })
  return res as unknown as Blob
}
