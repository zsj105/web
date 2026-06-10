import type { RouteRecordRaw } from 'vue-router';

export const pcRoutes: RouteRecordRaw[] = [
  {
    path: '/pc/fixed-asset',
    component: () => import('@/views/pc/layout.vue'),
    redirect: '/pc/fixed-asset/dashboard',
    meta: { app: 'fixed-asset', title: '固定资产' },
    children: [
      {
        path: 'dashboard',
        name: 'PcFixedAssetDashboard',
        component: () => import('@/views/pc/fixed-asset/dashboard.vue'),
        meta: { title: '资产可视化看板', icon: 'Histogram' },
      },
      {
        path: 'assets-list',
        name: 'PcFixedAssetAssetsList',
        component: () => import('@/views/pc/fixed-asset/assets-list.vue'),
        meta: { title: '资产台账管理', icon: 'Tickets' },
      },
    ],
  },

  {
    path: '/pc/resource-card',
    component: () => import('@/views/pc/layout.vue'),
    redirect: '/pc/resource-card/demands',
    meta: { app: 'resource-card', title: '资源卡管理' },
    children: [
      {
        path: 'demands',
        name: 'PcResourceCardDemands',
        component: () => import('@/views/pc/resource-card/demands.vue'),
        meta: { title: '招聘需求', icon: 'Collection', roles: ['*'] },
      },
      {
        path: 'allocate',
        name: 'PcResourceCardAllocate',
        component: () => import('@/views/pc/resource-card/allocate.vue'),
        meta: { title: '卡片分配', icon: 'Coin', roles: ['operator'] },
      },
      {
        path: 'newcomer',
        name: 'PcResourceCardNewcomer',
        component: () => import('@/views/pc/resource-card/newcomer.vue'),
        meta: { title: '新人跟进', icon: 'UserFilled', roles: ['operator'] },
      },
      {
        path: 'records',
        name: 'PcResourceCardRecords',
        component: () => import('@/views/pc/resource-card/records.vue'),
        meta: { title: '资金池流水', icon: 'Wallet', roles: ['manager', 'operator'] },
      },
    ],
  },

  {
    path: '/pc/quality-card',
    component: () => import('@/views/pc/layout.vue'),
    redirect: '/pc/quality-card/records',
    meta: { app: 'quality-card', title: '品控卡管理' },
    children: [
      {
        path: 'allocate',
        name: 'PcQualityCardAllocate',
        component: () => import('@/views/pc/quality-card/allocate.vue'),
        meta: { title: '分配管理', icon: 'Coin', roles: ['管理员'] },
      },
      {
        path: 'records',
        name: 'PcQualityCardRecords',
        component: () => import('@/views/pc/quality-card/records.vue'),
        meta: { title: '申请处理', icon: 'Collection', roles: ['管理员'] },
      },
      {
        path: 'apply',
        name: 'PcQualityCardApply',
        component: () => import('@/views/pc/quality-card/apply.vue'),
        meta: { title: '发起申请', icon: 'CirclePlusFilled', roles: ['C级', '私顾'] },
      },
    ],
  },

  // 向后兼容
  {
    path: '/pc/dashboard',
    redirect: '/pc/fixed-asset/dashboard',
  },
  {
    path: '/pc/assets-list',
    redirect: '/pc/fixed-asset/assets-list',
  },
];
