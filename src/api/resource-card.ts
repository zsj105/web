import request from './request'

export function getDemands(params?: Record<string, any>): Promise<any> {
  return request.get('/ResourceCard/demands', { params })
}

export function getLeaderBalances(params?: Record<string, any>): Promise<any> {
  return request.get('/ResourceCard/leader_balances', { params })
}

export function getRecords(params?: Record<string, any>): Promise<any> {
  return request.get('/ResourceCard/records', { params })
}

export function getDeptList(): Promise<any> {
  return request.get('/ResourceCard/dept_list')
}

export function getCurrentRole(): Promise<any> {
  return request.get('/ResourceCard/current_role')
}

export function getDemandLogs(batchNo: string, candidateId?: string): Promise<any> {
  let url = `/ResourceCard/demand_logs?batch_no=${batchNo}`
  if (candidateId) url += `&candidate_id=${candidateId}`
  return request.get(url)
}

export function applyDemand(data: any): Promise<any> {
  return request.post('/ResourceCard/apply', data)
}

export function updateProgress(data: any): Promise<any> {
  return request.post('/ResourceCard/update_progress', data)
}

export function allocateToLeader(data: any): Promise<any> {
  return request.post('/ResourceCard/allocate_to_leader', data)
}

export function silentAllocate(data: any): Promise<any> {
  return request.post('/ResourceCard/silent_allocate', data)
}

export function silentDeduct(data: any): Promise<any> {
  return request.post('/ResourceCard/silent_deduct', data)
}

export function manualDeduct(data: any): Promise<any> {
  return request.post('/ResourceCard/manual_deduct', data)
}

export function cancelDemand(data: any): Promise<any> {
  return request.post('/ResourceCard/cancel', data)
}

export function pollApprovals(): Promise<any> {
  return request.post('/ResourceCard/poll_approvals')
}

export function transferCandidate(data: any): Promise<any> {
  return request.post('/ResourceCard/transfer_candidate', data)
}

export function getTransferTargets(batchNo: string): Promise<any> {
  return request.get(`/ResourceCard/transfer_targets?batch_no=${batchNo}`)
}

export function getLeaderDeptStats(params: Record<string, any>): Promise<any> {
  return request.get('/ResourceCard/leader_dept_stats', { params })
}

export function getUserNames(): Promise<any> {
  return request.get('/ResourceCard/user_names')
}

export function getNewcomerList(params?: Record<string, any>): Promise<any> {
  return request.get('/ResourceCard/newcomer/list', { params })
}
