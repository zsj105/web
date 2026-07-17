import { createRouter, createWebHashHistory } from 'vue-router';
import { pcRoutes } from './pc';
import { mobileRoutes } from './mobile';
import { useUserStore } from '@/store/user';

function isMobileDevice(): boolean {
  const ua = navigator.userAgent.toLowerCase();
  return /mobile|android|iphone|ipad|phone/i.test(ua);
}

const pcToMobile: Record<string, string> = {
  '/pc/resource-card/index': '/mobile/resource-card/index',
  '/pc/fixed-asset/assets-list': '/pc/fixed-asset/assets-list',
};

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'Root',
      component: () => import('@/views/redirect.vue'),
    },
    ...pcRoutes,
    ...mobileRoutes,
    {
      path: '/dev-login',
      name: 'DevLogin',
      component: () => import('@/views/dev-login.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
});

router.beforeEach((to, _from) => {
  const userStore = useUserStore();

  // OAuth 重定向回来时，从 URL 查询参数中提取 token/uid/uname/did
  const hasUrlAuth = userStore.initFromUrlParams();
  if (hasUrlAuth) {
    const redirectPath = to.query.redirect as string || '';
    if (redirectPath) {
      if (isMobileDevice() && redirectPath.startsWith('/pc/')) {
        return pcToMobile[redirectPath] || redirectPath.replace('/pc/', '/mobile/');
      }
      return redirectPath;
    }
  }

  // 根路径根据设备分流
  if (to.path === '/') {
    // hash 模式下直接访问 /dev-login（不带 #）时修复
    if (window.location.pathname === '/dev-login') {
      return '/dev-login';
    }
    if (isMobileDevice()) {
      return '/mobile/resource-card/demands';
    } else {
      return '/pc/resource-card/demands';
    }
  }

  // 手机端访问 PC 路由时跳转到对应移动端路由
  if (isMobileDevice() && to.path.startsWith('/pc/')) {
    return pcToMobile[to.path] || to.path.replace('/pc/', '/mobile/');
  }

  // 没有 token 且不是 dev-login 页 → 跳转到提示页
  const publicRoutes = ['/mobile/fixed-asset/scan-result'];
  const isPublic = publicRoutes.some(p => to.path.startsWith(p));
  const isAppRoute = to.path.startsWith('/pc/') || to.path.startsWith('/mobile/');
  if (isAppRoute && !userStore.token && !isPublic) {
    return '/dev-login';
  }

  // 设置页面标题
  if (to.meta.title) {
    const appName = to.matched[0]?.meta?.title || '管理系统';
    document.title = `${to.meta.title} - ${appName}`;
  }
});

export default router;
