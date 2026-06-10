<template>
  <div class="mobile-home-container animate-slide-up">
    <!-- 顶部个人卡片（微信渐变风格） -->
    <div class="user-hero-card">
      <div class="user-meta">
        <div class="qy-avatar">云辉</div>
        <div class="user-text">
          <h4>童云辉</h4>
          <p>所属部门：财务中心</p>
        </div>
      </div>
      <div class="assets-brief">
        <div class="brief-item">
          <span class="num">3 件</span>
          <span class="lbl">名下资产</span>
        </div>
        <div class="brief-item">
          <span class="num">¥4,710.23</span>
          <span class="lbl">资产原值</span>
        </div>
      </div>
    </div>

    <!-- 金刚区快捷导航 -->
    <div class="quick-nav">
      <router-link to="/mobile/scan-inventory" class="nav-btn">
        <div class="btn-icon scan">🔍</div>
        <span>扫码盘点</span>
      </router-link>
      <router-link to="/mobile/flow-apply" class="nav-btn">
        <div class="btn-icon apply">📋</div>
        <span>领用调拨</span>
      </router-link>
      <router-link to="/mobile/assets-detail" class="nav-btn">
        <div class="btn-icon my">📦</div>
        <span>我的资产</span>
      </router-link>
    </div>

    <!-- 待办任务看板 -->
    <div class="task-section">
      <div class="section-header">
        <h5>待办审批 (企微通知)</h5>
        <span class="more-link">查看全部</span>
      </div>
      <div class="task-list">
        <div class="task-card">
          <div class="task-main">
            <span class="dot warning"></span>
            <div class="task-detail">
              <h6>维保超期预警</h6>
              <p>电脑主机 (ZC-2026-0001) 已使用36个月</p>
            </div>
          </div>
          <van-button size="small" plain type="warning" class="action-btn">处理</van-button>
        </div>
        
        <div class="task-card">
          <div class="task-main">
            <span class="dot info"></span>
            <div class="task-detail">
              <h6>肖雷军 提交的领用申请</h6>
              <p>申请资产：打印机 (佳能2900)</p>
            </div>
          </div>
          <van-button size="small" type="primary" class="action-btn">审批</van-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// 移动端企微工作台逻辑
</script>

<style scoped>
.mobile-home-container {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.user-hero-card {
  background: linear-gradient(135deg, #1890ff 0%, #0050b3 100%);
  border-radius: var(--radius-md);
  padding: 20px;
  color: #fff;
  box-shadow: 0 8px 24px rgba(24, 144, 255, 0.25);
}

.user-meta {
  display: flex;
  align-items: center;
  gap: 16px;
}

.qy-avatar {
  width: 48px;
  height: 48px;
  background: rgba(255, 255, 255, 0.2);
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
}

.user-text h4 {
  font-size: 18px;
  font-weight: 600;
}

.user-text p {
  font-size: 12px;
  opacity: 0.8;
  margin-top: 4px;
}

.assets-brief {
  display: flex;
  justify-content: space-around;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
}

.brief-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.brief-item .num {
  font-size: 18px;
  font-weight: 700;
}

.brief-item .lbl {
  font-size: 11px;
  opacity: 0.75;
  margin-top: 4px;
}

.quick-nav {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  background: #fff;
  padding: 16px;
  border-radius: var(--radius-md);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.03);
}

.nav-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: #334155;
  font-size: 12px;
  font-weight: 500;
}

.btn-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.btn-icon.scan { background-color: rgba(24, 144, 255, 0.1); color: var(--qy-primary); }
.btn-icon.apply { background-color: rgba(82, 196, 26, 0.1); color: var(--qy-success); }
.btn-icon.my { background-color: rgba(250, 173, 20, 0.1); color: var(--qy-warning); }

.task-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-header h5 {
  font-size: 14px;
  color: #1e293b;
  font-weight: 600;
}

.section-header .more-link {
  font-size: 11px;
  color: var(--qy-primary);
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-card {
  background: #fff;
  padding: 14px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.02);
}

.task-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.dot.warning { background-color: var(--qy-warning); }
.dot.info { background-color: var(--qy-primary); }

.task-detail h6 {
  font-size: 13px;
  color: #1e293b;
  font-weight: 600;
}

.task-detail p {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.action-btn {
  border-radius: 6px;
  font-size: 12px;
}
</style>
