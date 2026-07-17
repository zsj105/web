<template>
  <div class="mobile-layout">
    <van-nav-bar :title="navTitle" />

    <div class="mobile-body">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </div>

    <van-tabbar v-model="activeTab" route active-color="#1890ff" inactive-color="#94a3b8">
      <van-tabbar-item
        v-for="item in tabBarItems"
        :key="item.path"
        :to="item.path"
        :icon="item.icon"
      >{{ item.title }}</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const activeTab = ref(0);

const navTitle = computed(() => {
  return (route.meta?.title as string) || '管理系统';
});

const tabBarItems = computed(() => {
  const parent = route.matched[0];
  if (!parent?.children) return [];
  return parent.children
    .filter((child) => child.meta?.tabBar === true)
    .map((child) => ({
      path: parent.path + '/' + child.path,
      title: (child.meta?.title as string) || '',
      icon: (child.meta?.icon as string) || '',
    }));
});
</script>

<style scoped>
.mobile-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f7fa;
}

.mobile-body {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 50px;
}

:deep(.van-nav-bar) {
  background: var(--qy-primary);
}
:deep(.van-nav-bar__title) {
  color: #ffffff;
  font-weight: 600;
  font-size: 16px;
}
</style>
