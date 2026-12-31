<template>
  <div class="security-view">
    <section class="panel">
      <div class="panel-header">
        <div class="title-row">
          <h3>两步验证（TOTP）</h3>
          <span class="cap-badge" :class="enabled ? 'cap-upload' : 'cap-manage'">{{ enabled ? '已启用' : '未启用' }}</span>
        </div>
      </div>
      <div class="panel-body">
        <p class="hint">
          开启后，登录时除用户名和密码外，还需要输入身份验证器（Google Authenticator、Microsoft Authenticator、1Password 等）生成的 6 位验证码。
          即使密码泄露，没有验证器也无法登录。
        </p>

        <!-- 未启用：展示开启入口 / 设置向导 -->
        <template v-if="!enabled">
          <p v-if="loadingStatus" class="hint">加载状态中…</p>

          <button v-else-if="!setupData" class="btn-primary btn-sm" :disabled="loading" @click="startSetup">
            {{ loading ? '生成中…' : '启用两步验证' }}
          </button>

          <div v-else class="setup-box">
            <ol class="setup-steps">
              <li>打开身份验证器 App，选择「输入设置密钥」或扫描下方二维码</li>
              <li>输入 App 里显示的 6 位验证码，点击「确认启用」</li>
            </ol>

            <div class="setup-content">
              <div class="qr-wrap">
                <img v-if="qrDataUrl" :src="qrDataUrl" alt="两步验证二维码" />
              </div>
              <div class="secret-block">
                <div class="label">设置密钥（手动输入用）</div>
                <code class="secret-value">{{ setupData.secret }}</code>
                <div class="hint">也可以复制 otpauth 链接到支持链接导入的验证器：</div>
                <code class="uri">{{ setupData.otpauthUrl }}</code>
              </div>
            </div>

            <div class="verify-row">
              <input
                v-model="code"
                class="code-input"
                type="text"
                inputmode="numeric"
                maxlength="8"
                placeholder="6 位验证码"
                autocomplete="one-time-code"
                @keyup.enter="confirmEnable"
              />
              <button class="btn-primary btn-sm" :disabled="loading" @click="confirmEnable">
                {{ loading ? '验证中…' : '确认启用' }}
              </button>
              <button class="btn-secondary btn-sm" :disabled="loading" @click="cancelSetup">取消</button>
            </div>
          </div>
        </template>

        <!-- 已启用：关闭入口（需要当前验证码） -->
        <template v-else>
          <p class="hint">两步验证已启用。关闭账号的两步验证需要输入当前验证码。</p>
          <div class="verify-row">
            <input
              v-model="code"
              class="code-input"
              type="text"
              inputmode="numeric"
              maxlength="8"
              placeholder="6 位验证码"
              autocomplete="one-time-code"
              @keyup.enter="confirmDisable"
            />
            <button class="btn-danger btn-sm" :disabled="loading" @click="confirmDisable">
              {{ loading ? '验证中…' : '关闭两步验证' }}
            </button>
          </div>
        </template>

        <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>
        <p v-if="okMsg" class="ok-msg">{{ okMsg }}</p>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header"><h3>当前账号</h3></div>
      <div class="panel-body">
        <ul class="account-meta">
          <li><span class="k">用户名</span><span class="v">{{ authStore.userInfo.username }}</span></li>
          <li><span class="k">昵称</span><span class="v">{{ authStore.userInfo.nickname }}</span></li>
          <li><span class="k">角色</span><span class="v">{{ authStore.userInfo.role }}</span></li>
          <li><span class="k">两步验证</span><span class="v">{{ enabled ? '已启用' : '未启用' }}</span></li>
        </ul>
        <p class="hint">
          如果换了手机或丢失了验证器：请联系其他管理员在「用户管理」里点「重置两步验证」，重置后重新设置即可。
        </p>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../../stores/auth'
import {
  getTotpStatusApi,
  totpSetupApi,
  totpEnableApi,
  totpDisableApi
} from '../../api/auth'

const authStore = useAuthStore()

const enabled = ref(false)
const loadingStatus = ref(true)
const loading = ref(false)
const setupData = ref(null)
const qrDataUrl = ref('')
const code = ref('')
const errorMsg = ref('')
const okMsg = ref('')

onMounted(loadStatus)

async function loadStatus() {
  loadingStatus.value = true
  try {
    const res = await getTotpStatusApi()
    if (res.code === 200) {
      enabled.value = !!res.data?.enabled
    }
  } catch (e) {
    errorMsg.value = '读取两步验证状态失败，请刷新重试'
  } finally {
    loadingStatus.value = false
  }
}

async function startSetup() {
  errorMsg.value = ''
  okMsg.value = ''
  loading.value = true
  try {
    const res = await totpSetupApi()
    if (res.code === 200) {
      setupData.value = { secret: res.data.secret, otpauthUrl: res.data.otpauthUrl }
      code.value = ''
      await buildQr(res.data.otpauthUrl)
    } else {
      errorMsg.value = res.message || '生成密钥失败'
    }
  } catch (e) {
    errorMsg.value = e.response?.data?.message || e.message || '生成密钥失败'
  } finally {
    loading.value = false
  }
}

async function buildQr(text) {
  qrDataUrl.value = ''
  try {
    const QRCode = (await import('qrcode')).default
    qrDataUrl.value = await QRCode.toDataURL(text, { width: 420, margin: 1 })
  } catch (e) {
    // 二维码生成失败不影响手动输入密钥
    qrDataUrl.value = ''
  }
}

async function confirmEnable() {
  const c = normalizeCode()
  if (!c) return
  errorMsg.value = ''
  loading.value = true
  try {
    const res = await totpEnableApi(c)
    if (res.code === 200) {
      enabled.value = true
      setupData.value = null
      qrDataUrl.value = ''
      code.value = ''
      okMsg.value = '两步验证已启用，下次登录需要输入验证码。'
      if (authStore.userInfo) authStore.setUserInfo({ ...authStore.userInfo, totpEnabled: true })
    } else {
      errorMsg.value = res.message || '验证码不正确'
    }
  } catch (e) {
    errorMsg.value = e.response?.data?.message || e.message || '启用失败'
  } finally {
    loading.value = false
  }
}

async function confirmDisable() {
  const c = normalizeCode()
  if (!c) return
  if (!window.confirm('确定要关闭两步验证吗？关闭后登录只需用户名和密码。')) return
  errorMsg.value = ''
  loading.value = true
  try {
    const res = await totpDisableApi(c)
    if (res.code === 200) {
      enabled.value = false
      code.value = ''
      okMsg.value = '已关闭两步验证。'
      if (authStore.userInfo) authStore.setUserInfo({ ...authStore.userInfo, totpEnabled: false })
    } else {
      errorMsg.value = res.message || '验证码不正确'
    }
  } catch (e) {
    errorMsg.value = e.response?.data?.message || e.message || '关闭失败'
  } finally {
    loading.value = false
  }
}

function cancelSetup() {
  setupData.value = null
  qrDataUrl.value = ''
  code.value = ''
  errorMsg.value = ''
}

function normalizeCode() {
  const c = (code.value || '').replace(/\s+/g, '')
  if (!/^\d{6}$/.test(c)) {
    errorMsg.value = '请输入 6 位数字验证码'
    return ''
  }
  return c
}
</script>

<style scoped>
.security-view {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.setup-box {
  margin-top: 14px;
  padding: 18px;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 12px;
  background: var(--bg-hover, #fafafa);
}

.setup-steps {
  margin: 0 0 14px 18px;
  padding: 0;
  font-size: 13px;
  line-height: 1.9;
  color: var(--text-regular, #444);
}

.setup-content {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.qr-wrap {
  width: 188px;
  height: 188px;
  background: #fff;
  border-radius: 10px;
  border: 1px solid var(--border-color, #e5e7eb);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.qr-wrap img {
  width: 180px;
  height: 180px;
  display: block;
}

.secret-block {
  flex: 1;
  min-width: 240px;
}

.secret-block .label {
  font-size: 12px;
  color: var(--text-muted, #888);
  margin-bottom: 6px;
}

.secret-value {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 15px;
  letter-spacing: 1px;
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--bg-card, #fff);
  border: 1px dashed var(--border-color, #d5d5d5);
  user-select: all;
  word-break: break-all;
}

.uri {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: var(--text-muted, #888);
  word-break: break-all;
  user-select: all;
}

.verify-row {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 16px;
  flex-wrap: wrap;
}

.code-input {
  width: 150px;
  height: 36px;
  padding: 0 12px;
  border: 1.5px solid var(--border-color, #ddd);
  border-radius: 8px;
  font-size: 14px;
  letter-spacing: 2px;
  outline: none;
  background: var(--bg-card, #fff);
  color: var(--text-secondary, #333);
}

.code-input:focus {
  border-color: var(--color-primary, #378ADD);
}

.error-msg {
  color: var(--color-danger, #E24B4A);
  font-size: 13px;
  margin-top: 10px;
}

.ok-msg {
  color: #2e7d32;
  font-size: 13px;
  margin-top: 10px;
}

.account-meta {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
}

.account-meta li {
  display: flex;
  gap: 10px;
}

.account-meta .k {
  width: 76px;
  color: var(--text-muted, #888);
}

.account-meta .v {
  color: var(--text-primary, #222);
  font-weight: 500;
}
</style>
