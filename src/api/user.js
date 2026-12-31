import request from './request'

/** 用户列表 */
export function getUsersApi() {
  return request.get('/admin/users')
}

/** 创建用户 */
export function createUserApi(data) {
  return request.post('/admin/users', data)
}

/** 更新用户 */
export function updateUserApi(id, data) {
  return request.put(`/admin/users/${id}`, data)
}

/** 删除用户 */
export function deleteUserApi(id) {
  return request.delete(`/admin/users/${id}`)
}

/** 启用 / 停用账号（停用后无法登录，已签发令牌立即失效） */
export function setUserStatusApi(id, enabled) {
  return request.put(`/admin/users/${id}/status`, { enabled })
}

/** 管理员重置某账号的两步验证（用户换手机/丢失验证器时使用） */
export function resetUserTotpApi(id) {
  return request.post(`/admin/users/${id}/reset-totp`)
}

/** 获取用户权限 */
export function getUserPermissionsApi(userId) {
  return request.get(`/admin/users/${userId}/permissions`)
}

/** 添加权限条目 */
export function addUserPermissionApi(userId, data) {
  return request.post(`/admin/users/${userId}/permissions`, data)
}

/** 删除权限条目 */
export function removeUserPermissionApi(userId, permId) {
  return request.delete(`/admin/users/${userId}/permissions/${permId}`)
}

/** 授权与账号操作审计日志（仅管理员） */
export function getAuditLogsApi(size = 50) {
  return request.get('/admin/audit-logs', { params: { size } })
}

/** 以该账号视角预览可见范围（仅管理员） */
export function getUserPreviewApi(userId) {
  return request.get(`/admin/users/${userId}/preview`)
}
