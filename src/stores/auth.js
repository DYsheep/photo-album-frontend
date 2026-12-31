import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { loginApi as adminLogin, loginTotpApi, logoutApi, getUserInfoApi } from '../api/auth'

export const useAuthStore = defineStore('auth', () => {
  // 状态
  const token = ref(localStorage.getItem('admin_token') || '')

  /**
   * 读取缓存的用户信息
   *
   * localStorage 内容可能被历史版本、手工编辑或其他同源脚本写坏，
   * 直接 JSON.parse 会在 store 初始化（路由守卫第一次执行）时抛异常，
   * 整个应用白屏且无法自愈。这里解析失败就退化为空对象并清掉脏数据。
   */
  function readCachedUser() {
    const raw = localStorage.getItem('admin_user')
    if (!raw) return {}
    try {
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      localStorage.removeItem('admin_user')
      return {}
    }
  }

  const userInfo = ref(readCachedUser())
  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => userInfo.value?.role === 'admin')
  const canUpload = computed(() => isAdmin.value || userInfo.value?.canUpload === 1)
  const canManage = computed(() => isAdmin.value || userInfo.value?.canManage === 1)
  const canViewPrivate = computed(() => isAdmin.value || userInfo.value?.canViewPrivate === 1)
  /** 合集协作者：可进入合集管理页，但只能看到被指派负责的合集 */
  const isCollectionMember = computed(() => userInfo.value?.isCollectionMember === true)

  /** 写入登录态（token + 用户信息） */
  function applySession(data) {
    const { token: realToken, userInfo: realUser } = data
    token.value = realToken
    userInfo.value = realUser
    localStorage.setItem('admin_token', realToken)
    localStorage.setItem('admin_user', JSON.stringify(realUser))
    // 刚登录，视为已校验，避免紧接着的导航再打一次 /auth/userinfo
    lastVerifiedAt = Date.now()
  }

  /**
   * 登录
   *
   * 账号启用了两步验证时，密码正确只会返回 mfaRequired + mfaToken（5 分钟有效），
   * 此时尚未写入登录态，需要登录页继续调用 loginTotp 完成第二步。
   */
  async function login(loginForm) {
    try {
      const res = await adminLogin({
        username: loginForm.username,
        password: loginForm.password
      })

      if (res.data && res.data.mfaRequired) {
        return { code: 200, mfaRequired: true, mfaToken: res.data.mfaToken, message: '请输入两步验证码' }
      }

      applySession(res.data)
      return { code: 200, message: '登录成功', data: userInfo.value }
    } catch (error) {
      const msg = error.response?.data?.message || error.message || '登录失败'
      return { code: 401, message: msg, data: null }
    }
  }

  /** 两步验证第二步：中间令牌 + 6 位验证码 → 正式登录态 */
  async function loginTotp(mfaToken, code) {
    try {
      const res = await loginTotpApi({ mfaToken, code })
      applySession(res.data)
      return { code: 200, message: '登录成功', data: userInfo.value }
    } catch (error) {
      const msg = error.response?.data?.message || error.message || '验证失败'
      return { code: 401, message: msg, data: null }
    }
  }

  /**
   * 登出
   *
   * 先清理本地状态（界面即时反馈），再通知服务端吊销令牌：
   * 服务端会自增该账号的令牌版本，使这张令牌（以及其他设备上的会话）立即失效。
   */
  function logout() {
    const currentToken = token.value
    token.value = ''
    userInfo.value = {}
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
    if (currentToken) {
      // 失败不影响本地登出（例如离线或令牌已过期）
      logoutApi(currentToken).catch(() => {})
    }
  }

  /** 更新用户信息 */
  function setUserInfo(info) {
    userInfo.value = info
    localStorage.setItem('admin_user', JSON.stringify(info))
  }

  /**
   * 主动校验会话是否仍然有效
   *
   * 本地令牌可能已过期（默认 24 小时）或被服务端吊销，但界面仍显示已登录，
   * 表现为"后台能打开、所有操作 403"。进入后台路由前调用本方法；
   * 60 秒内只校验一次，避免每次跳转都多打一个请求。
   */
  let lastVerifiedAt = 0
  async function verifySession(force = false) {
    if (!token.value) return false
    if (!force && Date.now() - lastVerifiedAt < 60_000) return true
    try {
      const res = await getUserInfoApi()
      if (res && res.data) {
        userInfo.value = res.data
        localStorage.setItem('admin_user', JSON.stringify(res.data))
      }
      lastVerifiedAt = Date.now()
      return true
    } catch (e) {
      // 401 已由拦截器清理会话并跳转登录；网络抖动不当作登出
      if (e && (e.bizCode === 401 || (e.response && e.response.status === 401))) return false
      return true
    }
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    isAdmin,
    canUpload,
    canManage,
    canViewPrivate,
    verifySession,
    isCollectionMember,
    login,
    loginTotp,
    logout,
    setUserInfo
  }
})
