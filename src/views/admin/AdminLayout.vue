<template>
  <div class="admin-layout">
    <!-- 手机遮罩 -->
    <Transition name="fade">
      <div v-if="mobileMenuOpen" class="mobile-overlay" @click="mobileMenuOpen = false"></div>
    </Transition>
    <!-- 侧边栏 -->
    <aside class="sidebar" :class="{ collapsed: isCollapsed, 'mobile-open': mobileMenuOpen }">
      <div class="sidebar-header">
        <a href="/" class="sidebar-brand" title="返回前台首页">
          <EmojiIcon name="camera" :size="22" />
          <span v-show="!isCollapsed" class="sidebar-title">相册管理</span>
        </a>
        <button class="collapse-btn" @click="isCollapsed = !isCollapsed">
          <ChevronRight v-if="isCollapsed" :size="14" />
          <ChevronLeft v-else :size="14" />
        </button>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-group">
          <div class="nav-group-title">内容</div>
          <router-link to="/admin/dashboard" class="nav-item" active-class="active">
            <EmojiIcon name="bar-chart" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">数据概览</span>
          </router-link>
          <router-link to="/admin/upload" class="nav-item" active-class="active" v-if="canUpload">
            <EmojiIcon name="outbox-tray" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">上传图片</span>
          </router-link>
          <router-link to="/admin/photos" class="nav-item" active-class="active" v-if="canManage">
            <EmojiIcon name="framed-picture" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">照片管理</span>
          </router-link>
          <router-link to="/admin/categories" class="nav-item" active-class="active" v-if="canManage">
            <EmojiIcon name="file-folder" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">分类管理</span>
          </router-link>
          <router-link to="/admin/tags" class="nav-item" active-class="active" v-if="canManage">
            <EmojiIcon name="label" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">标签管理</span>
          </router-link>
          <router-link to="/admin/collections" class="nav-item" active-class="active" v-if="canManage || isCollectionMember">
            <EmojiIcon name="open-book" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">合集管理</span>
          </router-link>
        </div>

        <div class="nav-group" v-if="canManage || isAdmin">
          <div class="nav-group-title">系统</div>
          <router-link to="/admin/share" class="nav-item" active-class="active" v-if="canManage">
            <EmojiIcon name="link" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">分享管理</span>
          </router-link>
          <router-link to="/admin/users" class="nav-item" active-class="active" v-if="isAdmin">
            <EmojiIcon name="busts-in-silhouette" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">用户管理</span>
          </router-link>
        </div>

        <!-- 账号安全：所有已登录账号都可管理自己的两步验证 -->
        <div class="nav-group">
          <div class="nav-group-title">账号</div>
          <router-link to="/admin/security" class="nav-item" active-class="active">
            <EmojiIcon name="locked" class="nav-icon" :size="20" />
            <span v-show="!isCollapsed" class="nav-text">账号安全</span>
          </router-link>
        </div>
      </nav>

      <div class="sidebar-footer">
        <a href="/" target="_self" class="nav-item preview-link">
          <EmojiIcon name="house" class="nav-icon" :size="22" />
          <span v-show="!isCollapsed" class="nav-text">预览网站</span>
        </a>
      </div>
    </aside>

    <!-- 主内容区 -->
    <div class="main-area">
      <!-- 顶栏 -->
      <header class="topbar">
        <button class="mobile-menu-btn" @click="mobileMenuOpen = !mobileMenuOpen" aria-label="菜单">
          <span></span><span></span><span></span>
        </button>
        <div class="breadcrumb">
          <h2>{{ currentTitle }}</h2>
        </div>
        <div class="topbar-right">
          <a href="/" class="btn-secondary btn-sm topbar-preview" title="返回前台首页">
            <EmojiIcon name="house" :size="14" class="icon-inline" /> 查看网站
          </a>
          <span class="topbar-user">
            <span class="topbar-avatar">
              <EmojiIcon name="bust-in-silhouette" :size="15" />
            </span>
            <span class="topbar-username">{{ authStore.userInfo.nickname || '管理员' }}</span>
          </span>
          <button class="btn-secondary btn-sm" @click="handleLogout">退出登录</button>
        </div>
      </header>

      <!-- 页面内容 -->
      <main class="content-area">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import EmojiIcon from '../../components/EmojiIcon.vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const isAdmin = computed(() => authStore.isAdmin)
const canUpload = computed(() => authStore.canUpload || authStore.isAdmin)
const canManage = computed(() => authStore.canManage || authStore.isAdmin)
const isCollectionMember = computed(() => authStore.isCollectionMember === true)

const isCollapsed = ref(false)
const mobileMenuOpen = ref(false)

const currentTitle = computed(() => {
  const titleMap = {
    '/admin/dashboard': '数据概览',
    '/admin/upload': '上传图片',
    '/admin/photos': '照片管理',
    '/admin/categories': '分类管理',
    '/admin/tags': '标签管理',
    '/admin/collections': '合集管理',
    '/admin/share': '分享管理',
    '/admin/users': '用户管理',
    '/admin/security': '账号安全'
  }
  return titleMap[route.path] || '管理后台'
})

function handleLogout() {
  if (confirm('确定要退出登录吗？')) {
    authStore.logout()
    window.location.href = '/'
  }
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: var(--bg-secondary, #f0f2f5);
}

/* ===== 侧边栏 ===== */
.sidebar {
  width: 220px;
  background: var(--nav-bg, #1a1a2e);
  color: #ccc;
  display: flex;
  flex-direction: column;
  transition: width 0.25s;
  flex-shrink: 0;
}

.sidebar.collapsed {
  width: 64px;
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 0.5px solid rgba(255, 255, 255, 0.08);
}

.sidebar-title {
  font-size: 15px;
  font-weight: 500;
  color: #fff;
  margin-left: 8px;
  white-space: nowrap;
}

/* 侧边栏品牌区可点击回前台首页（此前只有底部"预览网站"，不够显眼） */
.sidebar-brand {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.sidebar-brand:hover .sidebar-title {
  color: #5DADE2;
}

.collapse-btn {
  margin-left: auto;
  background: none;
  border: none;
  color: #888;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
}

.collapse-btn:hover {
  color: #fff;
}

/* 导航 */
.sidebar-nav {
  flex: 1;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border-radius: 8px;
  color: #aaa;
  text-decoration: none;
  font-size: 14px;
  transition: all 0.2s;
  white-space: nowrap;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
}

/* 选中态：底色 + 左侧指示条（替代原先只有淡底色、层级不明显的问题） */
.nav-item.active {
  background: rgba(55, 138, 221, 0.2);
  color: #5DADE2;
  font-weight: 500;
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: -8px;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 18px;
  border-radius: 0 3px 3px 0;
  background: var(--color-primary, #378ADD);
}

.nav-icon {
  min-width: 22px;
  text-align: center;
  flex-shrink: 0;
}

.collapsed .nav-item {
  justify-content: center;
  padding: 11px;
}

.sidebar-footer {
  padding: 12px 8px;
  border-top: 0.5px solid rgba(255, 255, 255, 0.08);
}

.preview-link:hover {
  color: #97C459;
}

/* ===== 主区域 ===== */
.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.topbar {
  height: 58px;
  background: var(--bg-card, #fff);
  border-bottom: 0.5px solid var(--border-color, #e8e8e8);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 28px;
  flex-shrink: 0;
}

.breadcrumb h2 {
  font-size: 17px;
  color: var(--text-secondary, #333);
  font-weight: 500;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 顶栏用户信息：头像底 + 名称，统一成"胶囊"形态 */
.topbar-user {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 4px;
  border-radius: 999px;
  background: var(--bg-secondary, #f0f2f5);
  font-size: 13px;
  color: var(--text-regular, #555);
}

.topbar-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--bg-card, #fff);
  color: var(--color-primary, #378ADD);
}

.topbar-username {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-area {
  flex: 1;
  padding: 24px 28px;
  overflow-y: auto;
}

/* 手机汉堡按钮 */
.mobile-menu-btn {
  display: none;
  flex-direction: column;
  gap: 4px;
  background: none;
  border: none;
  padding: 4px;
  cursor: pointer;
  margin-right: 12px;
}
.mobile-menu-btn span {
  width: 20px;
  height: 2px;
  background: var(--text-regular, #555);
  border-radius: 2px;
}

/* 遮罩 */
.mobile-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.35);
  z-index: 98;
}

/* 过渡 */
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* 手机适配 */
@media (max-width: 768px) {
  .mobile-menu-btn { display: flex; }
  /* 手机上顶栏空间有限，回首页走侧边栏底部的"预览网站" */
  .topbar-preview { display: none; }
  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 99;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }
  .sidebar.mobile-open {
    transform: translateX(0);
  }
  .sidebar.collapsed { width: 220px; }
  .mobile-overlay { display: block; }
  .collapse-btn { display: none; }
  .topbar { padding: 0 12px; }
  .content-area { padding: 12px 10px; }
}
</style>
