<template>
  <div class="scan-container animate-slide-up">
    <!-- 未扫码状态：雷达扫描区 -->
    <div v-if="!activeAsset" class="scan-radar-card glass-panel">
      <div class="radar-box">
        <div class="radar-circle scale-up-1"></div>
        <div class="radar-circle scale-up-2"></div>
        <div class="radar-center">📷</div>
      </div>
      <van-button type="primary" block round class="scan-btn" @click="handleScan">
        唤起企微原生扫码
      </van-button>

      <div class="dev-mock-box">
        <p class="dev-tip">🔧 非企微环境调试专用模拟区：</p>
        <div class="mock-actions">
          <van-button size="small" plain type="primary" @click="simulateScan('ZC-2026-0001')">
            模拟扫码 ZC-2026-0001
          </van-button>
          <van-button size="small" plain type="success" @click="simulateScan('ZC-2026-0002')">
            模拟扫码 ZC-2026-0002
          </van-button>
        </div>
      </div>
    </div>

    <!-- 已扫码匹配到资产状态：盘点卡片登记 -->
    <div v-else class="inventory-card glass-panel animate-slide-up">
      <div class="card-header">
        <span class="asset-icon">📦</span>
        <div class="asset-title">
          <h4>{{ activeAsset.name }}</h4>
          <p>编码: {{ activeAsset.code }}</p>
        </div>
        <van-tag :type="activeAsset.status === '使用中' ? 'success' : 'warning'">
          {{ activeAsset.status }}
        </van-tag>
      </div>

      <!-- 资产明细 -->
      <div class="asset-specs">
        <div class="spec-row"><span class="lbl">规格型号:</span> <span class="val">{{ activeAsset.model }}</span></div>
        <div class="spec-row"><span class="lbl">使用人:</span> <span class="val">{{ activeAsset.user }}</span></div>
        <div class="spec-row"><span class="lbl">存放地点:</span> <span class="val">{{ activeAsset.location }}</span></div>
        <div class="spec-row"><span class="lbl">使用部门:</span> <span class="val">{{ activeAsset.department }}</span></div>
      </div>

      <!-- 盘点结果登记表单 -->
      <div class="check-form">
        <h5>盘点结果登记</h5>
        <van-radio-group v-model="checkResult" direction="horizontal" class="radio-group">
          <van-radio name="正常" checked-color="#1890ff">账实相符</van-radio>
          <van-radio name="盘亏" checked-color="#ff4d4f">盘亏异常</van-radio>
          <van-radio name="位置不符" checked-color="#faad14">存放地变更</van-radio>
        </van-radio-group>
        
        <van-field
          v-model="checkRemark"
          rows="2"
          autosize
          label="备注"
          type="textarea"
          placeholder="请输入盘点备注或异常说明..."
          class="remark-field"
        />
      </div>

      <div class="action-row">
        <van-button block type="primary" round @click="submitCheck">确认提交盘点</van-button>
        <van-button block plain round class="cancel-btn" @click="resetScan">重新扫码</van-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useAssetsStore, type AssetRecord } from '@/store/fixed-asset';
import { scanQRCode } from '@/utils/wechat';
import { showToast, showLoadingToast, closeToast } from 'vant';

const assetsStore = useAssetsStore();

const activeAsset = ref<AssetRecord | null>(null);
const checkResult = ref('正常');
const checkRemark = ref('');

// 唤起企微原生扫码
async function handleScan() {
  try {
    const code = await scanQRCode();
    if (code) {
      matchAsset(code);
    }
  } catch (err: any) {
    showToast({
      message: '请使用下方模拟区进行调试',
      position: 'bottom',
    });
  }
}

// 模拟扫码调试
function simulateScan(code: string) {
  showLoadingToast({ message: '扫描中...', forbidClick: true });
  setTimeout(() => {
    closeToast();
    matchAsset(code);
  }, 600);
}

// 匹配 Store 中的资产记录
function matchAsset(code: string) {
  const matched = assetsStore.assetsList.find(item => item.code === code);
  if (matched) {
    activeAsset.value = { ...matched };
    checkResult.value = '正常';
    checkRemark.value = '';
    showToast({ type: 'success', message: '已匹配资产卡片' });
  } else {
    showToast({ type: 'fail', message: '未找到匹配的资产' });
  }
}

// 提交盘点，变更资产备注和状态
function submitCheck() {
  if (!activeAsset.value) return;
  
  // 查找 Store 中的对应项目并更新
  const target = assetsStore.assetsList.find(item => item.code === activeAsset.value!.code);
  if (target) {
    target.remark = `[2026-05-21 盘点]: 结果为【${checkResult.value}】，备注: ${checkRemark.value || '无'}`;
    if (checkResult.value === '盘亏') {
      target.status = '丢失';
    }
  }

  showToast({
    type: 'success',
    message: '盘点结果提交成功！',
    onClose: () => {
      resetScan();
    }
  });
}

function resetScan() {
  activeAsset.value = null;
}
</script>

<style scoped>
.scan-container {
  padding: 16px;
  height: 100%;
}

.scan-radar-card {
  background: #fff;
  border-radius: var(--radius-md);
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
}

.radar-box {
  width: 140px;
  height: 140px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.radar-circle {
  position: absolute;
  width: 100%;
  height: 100%;
  border: 1px solid rgba(24, 144, 255, 0.3);
  border-radius: 50%;
}

.scale-up-1 {
  animation: radarPulse 2s infinite linear;
}
.scale-up-2 {
  animation: radarPulse 2s infinite linear;
  animation-delay: 1s;
}

.radar-center {
  width: 60px;
  height: 60px;
  background: var(--qy-primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24px;
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.4);
  z-index: 2;
}

@keyframes radarPulse {
  0% {
    transform: scale(0.4);
    opacity: 1;
  }
  100% {
    transform: scale(1.1);
    opacity: 0;
  }
}

.scan-btn {
  background: var(--qy-primary);
  border: none;
  font-weight: 500;
}

.dev-mock-box {
  width: 100%;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  padding: 12px;
  border-radius: 8px;
}

.dev-tip {
  font-size: 11px;
  color: #64748b;
  margin-bottom: 8px;
}

.mock-actions {
  display: flex;
  gap: 8px;
}

.mock-actions :deep(.van-button) {
  flex: 1;
  font-size: 11px;
}

.inventory-card {
  background: #fff;
  padding: 20px;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 20px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 16px;
}

.asset-icon {
  font-size: 24px;
  background: rgba(24, 144, 255, 0.1);
  padding: 6px;
  border-radius: 6px;
}

.asset-title {
  flex: 1;
}

.asset-title h4 {
  font-size: 15px;
  color: #1e293b;
  font-weight: 600;
}

.asset-title p {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.asset-specs {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #f8fafc;
  padding: 12px;
  border-radius: 8px;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
}

.spec-row .lbl { color: #64748b; }
.spec-row .val { color: #1e293b; font-weight: 500; }

.check-form h5 {
  font-size: 13px;
  color: #1e293b;
  font-weight: 600;
  margin-bottom: 12px;
}

.radio-group {
  margin-bottom: 12px;
}

.remark-field {
  padding: 8px 0;
  border-bottom: 1px solid #f1f5f9;
}

.action-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}

.cancel-btn {
  color: #64748b;
}
</style>
