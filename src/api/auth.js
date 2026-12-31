import request from './request'

// ========== 认证相关 API ==========

/** 管理员登录 */
export function loginApi(data) {
  return request.post('/auth/login', data)
}

/** 两步验证登录：密码验证通过后，用中间令牌 + 6 位验证码换取正式令牌 */
export function loginTotpApi(data) {
  return request.post('/auth/login/totp', data)
}

/** 查询当前账号两步验证状态 */
export function getTotpStatusApi() {
  return request.get('/auth/totp')
}

/** 开始设置两步验证：服务端生成新密钥（此时尚未启用） */
export function totpSetupApi() {
  return request.post('/auth/totp/setup')
}

/** 提交验证码，启用两步验证 */
export function totpEnableApi(code) {
  return request.post('/auth/totp/enable', { code })
}

/** 关闭两步验证（需当前有效验证码） */
export function totpDisableApi(code) {
  return request.post('/auth/totp/disable', { code })
}

/**
 * 退出登录：通知服务端吊销当前令牌（令牌版本自增，旧令牌立即失效）
 * @param {string} [token] 本地已清除时可显式传入令牌，确保请求能携带身份
 */
export function logoutApi(token) {
  const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
  return request.post('/auth/logout', {}, config)
}

/** 获取当前用户信息 */
export function getUserInfoApi() {
  return request.get('/auth/userinfo')
}
