<template>
  <div class="pc-layout">
    <aside class="sidebar" :class="[{ collapsed: sidebarCollapsed }, appKey === 'resource-card' ? 'rc-theme' : '']">
      <div class="logo">
        <el-icon class="logo-icon" :size="22"><OfficeBuilding /></el-icon>
        <h2 v-show="!sidebarCollapsed">{{ appTitle }}</h2>
      </div>
      <nav class="menu">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="menu-item"
          active-class="active"
          :title="sidebarCollapsed ? item.title : ''"
        >
          <el-icon class="icon" :size="16">
            <component :is="item.icon" />
          </el-icon>
          <span v-show="!sidebarCollapsed" class="menu-text">{{ item.title }}</span>
        </router-link>
      </nav>
      <div v-if="appKey !== 'resource-card'" class="sidebar-footer">
        <div class="user-badge" :title="sidebarCollapsed ? `${displayName} (${roleText})` : ''">
          <div class="avatar">{{ userInitials }}</div>
          <div v-show="!sidebarCollapsed" class="user-info">
            <span class="name">{{ displayName }}</span>
            <span class="role">{{ roleText }}</span>
          </div>
        </div>
      </div>
    </aside>

    <main class="main-content" :class="appKey === 'resource-card' ? 'rc-content' : ''">
      <header class="header" :class="appKey === 'resource-card' ? 'rc-header' : 'glass-panel'">
        <div class="header-left">
          <el-button :icon="sidebarCollapsed ? Expand : Fold" text circle size="default" @click="toggleSidebar" />
          <h3>{{ currentRouteTitle }}</h3>
        </div>
        <div class="header-right">
          <template v-if="appKey === 'resource-card'">
            <div class="user-badge rc-user">
              <div class="user-info">
                <span class="name">{{ displayName }}</span>
                <span class="role">{{ roleText }}</span>
              </div>
            </div>
          </template>
          <span class="env-time">{{ currentDate }}</span>
        </div>
      </header>

      <section class="content-body">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useUserStore } from '@/store/user';
import { Expand, Fold, OfficeBuilding, Collection, Coin, UserFilled, Wallet, CirclePlusFilled, Histogram, Tickets } from '@element-plus/icons-vue';

const iconMap: Record<string, any> = {
  Collection, Coin, UserFilled, Wallet, CirclePlusFilled, Histogram, Tickets, OfficeBuilding,
};

const route = useRoute();
const userStore = useUserStore();

const SIDEBAR_KEY = 'pc_sidebar_collapsed';
const sidebarCollapsed = ref(localStorage.getItem(SIDEBAR_KEY) === '1');

const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value;
  localStorage.setItem(SIDEBAR_KEY, sidebarCollapsed.value ? '1' : '0');
};

const appKey = computed(() => route.matched[0]?.meta?.app as string || '');

watch(appKey, (val) => {
  if (val === 'resource-card') userStore.fetchRcRole();
  if (val === 'quality-card') userStore.fetchQcRoles();
}, { immediate: true });

const appTitle = computed(() => {
  return (route.matched[0]?.meta?.title as string) || '资产管理系统';
});

const currentRouteTitle = computed(() => {
  return (route.meta?.title as string) || appTitle.value;
});

const currentDate = computed(() => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
});

const displayName = computed(() => {
  return userStore.uname || userStore.uid || '未知用户';
});

const userInitials = computed(() => {
  const name = displayName.value;
  if (name.length >= 2) return name.substring(0, 2);
  return name;
});

const roleText = computed(() => {
  const app = route.matched[0]?.meta?.app as string;
  if (app === 'resource-card') return userStore.rcRole || '';
  if (app === 'quality-card') return (userStore.qcRoles?.[0] || '');
  if (app === 'fixed-asset') return '管理员';
  return '';
});

function hasAccess(roles?: string[]): boolean {
  if (!roles || roles.length === 0 || roles.includes('*')) return true;
  const app = route.matched[0]?.meta?.app as string;
  if (app === 'resource-card') return roles.includes(userStore.rcRole);
  if (app === 'quality-card') return roles.some(r => userStore.qcRoles.includes(r));
  return false;
}

const menuItems = computed(() => {
  const parent = route.matched[0];
  if (!parent?.children) return [];
  return parent.children
    .filter((child) => child.meta?.showInMenu !== false)
    .filter((child) => hasAccess(child.meta?.roles as string[] | undefined))
    .map((child) => ({
      path: parent.path + '/' + child.path,
      title: (child.meta?.title as string) || '',
      icon: iconMap[(child.meta?.icon as string)] || Document,
    }));
});
</script>

<style scoped>
.pc-layout {
  display: flex;
  height: 100vh;
  background: #0f172a;
  overflow: hidden;
}

.sidebar {
  width: 220px;
  background: #1e3a5f;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(255, 255, 255, 0.05);
  transition: width .25s ease;
  flex-shrink: 0;
}

.sidebar.rc-theme {
  background: linear-gradient(180deg, #fce4ec 0%, #f8bbd0 100%);
}

.sidebar.collapsed {
  width: 64px;
}

.sidebar.collapsed .logo { justify-content: center; padding: 24px 0; }
.sidebar.collapsed .menu-item { justify-content: center; padding: 12px 0; }
.sidebar.collapsed .user-badge { justify-content: center; }
.sidebar.collapsed .icon { margin: 0; }

.logo {
  padding: 20px 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.rc-theme .logo {
  border-bottom: 1px solid rgba(233, 30, 99, 0.15);
}

.logo-icon {
  color: #60a5fa;
}

.rc-theme .logo-icon {
  color: #ec407a;
}

.logo h2 {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: #f1f5f9;
}

.rc-theme .logo h2 {
  color: #880e4f;
}

.menu {
  flex: 1;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  color: #cbd5e1;
  text-decoration: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  transition: all .2s ease;
}

.menu-item .icon {
  color: #94a3b8;
  transition: color .2s ease;
}

.rc-theme .menu-item {
  color: #6a1b4d;
}

.rc-theme .menu-item .icon {
  color: #ad4475;
}

.menu-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.menu-item:hover .icon { color: #fff; }

.rc-theme .menu-item:hover {
  background: rgba(233, 30, 99, 0.1);
  color: #880e4f;
}

.rc-theme .menu-item:hover .icon { color: #d81b60; }

.menu-item.active {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: #fff;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.4);
}

.menu-item.active .icon { color: #fff; }

.rc-theme .menu-item.active {
  background: linear-gradient(135deg, #f06292, #ec407a);
  box-shadow: 0 4px 12px rgba(236, 64, 122, 0.4);
}

.sidebar-footer {
  padding: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}

.user-badge {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.05);
  padding: 10px;
  border-radius: 6px;
}

.avatar {
  width: 36px;
  height: 36px;
  background: var(--qy-primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: bold;
  font-size: 12px;
}

.sidebar .user-info {
  display: flex;
  flex-direction: column;
  color: #fff;
}

.sidebar .user-info .name {
  font-size: 14px;
  font-weight: 500;
}

.sidebar .user-info .role {
  font-size: 11px;
  color: #64748b;
}

.rc-user {
  display: flex;
  align-items: center;
  padding: 4px 12px 4px 16px;
  background: linear-gradient(135deg, #fce4ec 0%, #f8bbd0 50%, #fce4ec 100%);
  border-radius: 20px;
  border: 1px solid rgba(233, 30, 99, 0.15);
}

.rc-user .user-info {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.rc-user .user-info .name {
  font-size: 15px;
  font-weight: 600;
  color: #880e4f;
}

.rc-user .user-info .role {
  font-size: 12px;
  color: #d81b60;
  font-weight: 500;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f1f5f9;
  overflow: hidden;
}

.header {
  height: 64px;
  margin: 16px 20px 0 20px;
  flex-shrink: 0;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,.06);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  transition: all .2s ease;
}

.rc-header {
  background: linear-gradient(135deg, #fff5f7 0%, #ffffff 100%);
  margin: 0;
  border-radius: 0;
}

.header h3 {
  font-size: 16px;
  color: #1e293b;
  font-weight: 600;
  margin: 0;
}

.rc-header h3 {
  color: #880e4f;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.qy-tag {
  background: rgba(24, 144, 255, 0.1);
  color: var(--qy-primary);
  border: 1px solid rgba(24, 144, 255, 0.2);
  padding: 2px 8px;
  font-size: 11px;
  border-radius: 4px;
}

.env-time {
  font-size: 12px;
  color: #64748b;
}

.content-body {
  flex: 1;
  padding: 12px 16px;
  min-height: 0;
  overflow-y: auto;
}

.rc-content {
  --qy-primary: #ec407a;
  --qy-primary-hover: #f06292;
  --qy-primary-light: rgba(233, 30, 99, 0.1);
  background: linear-gradient(135deg, #fdf2f5 0%, #f1f5f9 100%);
}

.rc-content .content-body {
  background: linear-gradient(180deg, #fdf2f5 0%, #f8f9fa 100%);
  padding: 0 0 2px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity .2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
