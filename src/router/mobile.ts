import type { RouteRecordRaw } from 'vue-router';

export const mobileRoutes: RouteRecordRaw[] = [
  // ===== 固定资产 =====
  {
    path: '/mobile/fixed-asset',
    component: () => import('@/views/mobile/layout.vue'),
    redirect: '/mobile/fixed-asset/home',
    meta: { app: 'fixed-asset', title: '固定资产' },
    children: [
      {
        path: 'home',
        name: 'MobileFixedAssetHome',
        component: () => import('@/views/mobile/fixed-asset/home.vue'),
        meta: { title: '工作台', icon: 'apps-o', tabBar: true },
      },
      {
        path: 'scan-inventory',
        name: 'MobileFixedAssetScanInventory',
        component: () => import('@/views/mobile/fixed-asset/scan-inventory.vue'),
        meta: { title: '扫码盘点', icon: 'scan', tabBar: true },
      },
      {
        path: 'assets-detail/:id?',
        name: 'MobileFixedAssetAssetsDetail',
        component: () => import('@/views/mobile/fixed-asset/assets-detail.vue'),
        meta: { title: '资产履历卡片' },
      },
      {
        path: 'flow-apply',
        name: 'MobileFixedAssetFlowApply',
        component: () => import('@/views/mobile/fixed-asset/flow-apply.vue'),
        meta: { title: '流转申请', icon: 'notes-o', tabBar: true },
      },
    ],
  },

  // ===== 资源卡 =====
  {
    path: '/mobile/resource-card',
    component: () => import('@/views/mobile/layout.vue'),
    redirect: '/mobile/resource-card/index',
    meta: { app: 'resource-card', title: '资源卡' },
    children: [
      {
        path: 'index',
        name: 'MobileResourceCardIndex',
        component: () => import('@/views/mobile/resource-card/index.vue'),
        meta: { title: '资金池', icon: 'home-o', tabBar: true },
      },
      {
        path: 'demands',
        name: 'MobileResourceCardDemands',
        component: () => import('@/views/mobile/resource-card/demands.vue'),
        meta: { title: '招聘队列', icon: 'records-o', tabBar: true },
      },
      {
        path: 'allocate',
        name: 'MobileResourceCardAllocate',
        component: () => import('@/views/mobile/resource-card/allocate.vue'),
        meta: { title: '卡片分配', icon: 'exchange-o', tabBar: true },
      },
      {
        path: 'newcomer',
        name: 'MobileResourceCardNewcomer',
        component: () => import('@/views/mobile/resource-card/newcomer.vue'),
        meta: { title: '新人跟踪', icon: 'user-o', tabBar: true },
      },
      {
        path: 'records',
        name: 'MobileResourceCardRecords',
        component: () => import('@/views/mobile/resource-card/records.vue'),
        meta: { title: '资金池流水' },
      },
    ],
  },

  // ===== 品控卡 =====
  {
    path: '/mobile/quality-card',
    component: () => import('@/views/mobile/layout.vue'),
    redirect: '/mobile/quality-card/index',
    meta: { app: 'quality-card', title: '品控卡' },
    children: [
      {
        path: 'index',
        name: 'MobileQualityCardIndex',
        component: () => import('@/views/mobile/quality-card/index.vue'),
        meta: { title: '品控卡首页', icon: 'vip-card-o', tabBar: true },
      },
      {
        path: 'allocate',
        name: 'MobileQualityCardAllocate',
        component: () => import('@/views/mobile/quality-card/allocate.vue'),
        meta: { title: '品控卡分配', icon: 'send-gift-o', tabBar: true },
      },
      {
        path: 'records',
        name: 'MobileQualityCardRecords',
        component: () => import('@/views/mobile/quality-card/records.vue'),
        meta: { title: '申请处理', icon: 'service-o', tabBar: true },
      },
      {
        path: 'apply',
        name: 'MobileQualityCardApply',
        component: () => import('@/views/mobile/quality-card/apply.vue'),
        meta: { title: '发起申请' },
      },
    ],
  },

  // 向后兼容
  {
    path: '/mobile/home',
    redirect: '/mobile/fixed-asset/home',
  },
  {
    path: '/mobile/scan-inventory',
    redirect: '/mobile/fixed-asset/scan-inventory',
  },
  {
    path: '/mobile/assets-detail/:id?',
    redirect: '/mobile/fixed-asset/assets-detail/:id?',
  },
  {
    path: '/mobile/flow-apply',
    redirect: '/mobile/fixed-asset/flow-apply',
  },
];
