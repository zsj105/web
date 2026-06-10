import request from './request'

export function getBalanceDetail(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/BalanceDetail', { params })
}

export function getBalanceList(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/BalanceList', { params })
}

export function getRecordList(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/RecordList', { params })
}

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

export function applyRemind(data: any): Promise<any> {
  return request.post('/QualityCard/ApplyRemind', data)
}

export function pollApprovals(): Promise<any> {
  return request.post('/QualityCard/PollApprovals')
}

export function allocate(data: any): Promise<any> {
  return request.post('/QualityCard/Allocate', data)
}

export function distributeToC(data: any): Promise<any> {
  return request.post('/QualityCard/DistributeToC', data)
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

export function getSupplementPrice(params: Record<string, any>): Promise<any> {
  return request.get('/QualityCard/SupplementPrice', { params })
}
