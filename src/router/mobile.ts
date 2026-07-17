import type { RouteRecordRaw } from 'vue-router';

export const mobileRoutes: RouteRecordRaw[] = [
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
    redirect: '/mobile/quality-card/records',
    meta: { app: 'quality-card', title: '品控卡' },
    children: [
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

  // ===== 固定资产（扫码落地页） =====
  {
    path: '/mobile/fixed-asset/scan-result/:id',
    name: 'MobileFixedAssetScanResult',
    component: () => import('@/views/mobile/fixed-asset/scan-result.vue'),
    meta: { title: '资产详情' },
  },
];

