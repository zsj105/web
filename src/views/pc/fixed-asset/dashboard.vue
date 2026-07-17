<template>
  <div class="dashboard-container animate-slide-up">
    <div class="stat-grid">
      <div class="stat-card glass-panel">
        <div class="stat-icon val">💰</div>
        <div class="stat-info">
          <span class="label">资产总净值</span>
          <span class="value">¥ {{ formatAmount(dashboard?.totalAmount) }}</span>
        </div>
      </div>
      <div class="stat-card glass-panel">
        <div class="stat-icon net">💎</div>
        <div class="stat-info">
          <span class="label">资产总数</span>
          <span class="value">{{ dashboard?.totalCount ?? 0 }} 件</span>
        </div>
      </div>
      <div class="stat-card glass-panel">
        <div class="stat-icon count" style="background: rgba(82, 196, 26, 0.1);">✅</div>
        <div class="stat-info">
          <span class="label">使用中</span>
          <span class="value">{{ dashboard?.inUseCount ?? 0 }} 件</span>
        </div>
      </div>
      <div class="stat-card glass-panel">
        <div class="stat-icon dep" style="background: rgba(250, 173, 20, 0.1);">⏸️</div>
        <div class="stat-info">
          <span class="label">闲置中</span>
          <span class="value">{{ dashboard?.idleCount ?? 0 }} 件</span>
        </div>
      </div>
    </div>

    <div class="chart-row">
      <div class="chart-box glass-panel">
        <h4>部门资产分布（数量）</h4>
        <div ref="pieChartRef" class="chart-dom"></div>
      </div>

      <div class="chart-box glass-panel">
        <h4>部门资产分布（金额）</h4>
        <div ref="barChartRef" class="chart-dom"></div>
      </div>
    </div>

    <div class="todo-box glass-panel">
        <h4>待办审批与预警</h4>
        <div class="todo-list">
          <div v-if="dashboard?.todoList?.length">
            <div
              v-for="(todo, idx) in dashboard.todoList"
              :key="idx"
              class="todo-item"
              :class="todoClass(todo.type)"
            >
              <span class="badge">{{ todo.type }}</span>
              <div class="todo-desc">
                <h5>{{ todo.title }}</h5>
                <p>{{ todo.time }}</p>
              </div>
              <button class="action-btn">处理</button>
            </div>
          </div>
          <div v-else class="empty-todo">
            <p>暂无待办事项</p>
          </div>
        </div>
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, onBeforeUnmount } from 'vue';
import { init, use } from 'echarts/core';
import { PieChart } from 'echarts/charts';
import { TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { ECharts } from 'echarts/core';
import { useAssetsStore } from '@/store/fixed-asset';

use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer]);

const assetsStore = useAssetsStore();
const dashboard = computed(() => assetsStore.dashboard);

const pieChartRef = ref<HTMLDivElement | null>(null);
const barChartRef = ref<HTMLDivElement | null>(null);
let myChart: ECharts | null = null;
let barChart: ECharts | null = null;

function formatAmount(val: number | undefined): string {
  if (!val) return '0.00';
  if (val >= 10000) {
    return (val / 10000).toFixed(2) + ' 万';
  }
  return val.toFixed(2);
}

function todoClass(type: string): string {
  if (type.includes('维保')) return 'warn';
  if (type.includes('领用') || type.includes('审批')) return 'info';
  if (type.includes('异常') || type.includes('盘点')) return 'danger';
  return '';
}

function initChart() {
  if (!pieChartRef.value || !dashboard.value) return;
  myChart = init(pieChartRef.value);
  const stats = dashboard.value.departmentStats || [];
  myChart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: '{b} : {c} 件 ({d}%)'
    },
    legend: {
      bottom: '10px',
      left: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 8,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 16, fontWeight: 'bold' }
        },
        labelLine: { show: false },
        data: stats.length
          ? stats.map((s: { department: string; count: number }) => ({
              name: s.department || '未分配',
              value: s.count,
            }))
          : [{ value: 1, name: '暂无数据' }],
      },
    ],
  });
}

function initBarChart() {
  if (!barChartRef.value || !dashboard.value) return;
  barChart = init(barChartRef.value);
  const stats = dashboard.value.departmentStats || [];
  barChart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: '{b} : ¥{c} ({d}%)'
    },
    legend: {
      bottom: '10px',
      left: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 8,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 16, fontWeight: 'bold' }
        },
        labelLine: { show: false },
        data: stats.length
          ? stats.map((s: { department: string; amount: number }) => ({
              name: s.department || '未分配',
              value: s.amount || 0,
            }))
          : [{ value: 1, name: '暂无数据' }],
      },
    ],
  });
}

function handleResize() {
  myChart?.resize();
  barChart?.resize();
}

onMounted(() => {
  assetsStore.fetchDashboard();
  window.addEventListener('resize', handleResize);
});

watch(dashboard, () => {
  initChart();
  initBarChart();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  myChart?.dispose();
  barChart?.dispose();
});
</script>

<style scoped>
.dashboard-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  border-radius: var(--radius-md);
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.04);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.stat-icon.val { background: rgba(24, 144, 255, 0.1); }
.stat-icon.dep { background: rgba(250, 173, 20, 0.1); }
.stat-icon.net { background: rgba(82, 196, 26, 0.1); }
.stat-icon.count { background: rgba(144, 19, 254, 0.1); }

.stat-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-info .label {
  font-size: 13px;
  color: #64748b;
}

.stat-info .value {
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
}

.visual-row {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 20px;
}

.chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

@media (max-width: 1024px) {
  .visual-row,
  .chart-row {
    grid-template-columns: 1fr;
  }
}

.chart-box, .todo-box {
  background: #fff;
  padding: 24px;
  border-radius: var(--radius-md);
  min-height: 380px;
  display: flex;
  flex-direction: column;
}

h4 {
  font-size: 15px;
  color: #1e293b;
  margin-bottom: 20px;
  font-weight: 600;
  border-left: 4px solid var(--qy-primary);
  padding-left: 8px;
}

.chart-dom {
  flex: 1;
  width: 100%;
  min-height: 280px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: #f8fafc;
  border-left: 4px solid #cbd5e1;
  border-radius: 4px;
  transition: var(--transition-smooth);
}

.todo-item:hover {
  transform: translateX(4px);
}

.todo-item.warn { border-left-color: var(--qy-warning); }
.todo-item.info { border-left-color: var(--qy-primary); }
.todo-item.danger { border-left-color: var(--qy-danger); }

.badge {
  padding: 4px 8px;
  font-size: 11px;
  border-radius: 4px;
  font-weight: bold;
}
.todo-item.warn .badge { background: rgba(250, 173, 20, 0.1); color: var(--qy-warning); }
.todo-item.info .badge { background: rgba(24, 144, 255, 0.1); color: var(--qy-primary); }
.todo-item.danger .badge { background: rgba(255, 77, 79, 0.1); color: var(--qy-danger); }

.todo-desc {
  flex: 1;
}

.todo-desc h5 {
  font-size: 13px;
  color: #1e293b;
  font-weight: 600;
}

.todo-desc p {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 4px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 12px;
  cursor: pointer;
  transition: var(--transition-smooth);
}

.action-btn:hover {
  background: #f1f5f9;
}

.action-btn.primary {
  background: var(--qy-primary);
  color: #fff;
  border-color: var(--qy-primary);
}
.action-btn.primary:hover {
  background: var(--qy-primary-hover);
}

.action-btn.danger {
  background: var(--qy-danger);
  color: #fff;
  border-color: var(--qy-danger);
}
.action-btn.danger:hover {
  opacity: 0.9;
}

.empty-todo {
  padding: 40px 0;
  text-align: center;
  color: #94a3b8;
}
</style>