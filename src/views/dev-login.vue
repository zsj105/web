<template>
  <div class="dev-login">
    <div class="card">
      <template v-if="isDev">
        <h2>开发环境登录</h2>
        <p class="hint">输入企微 user_id 跳过 OAuth 认证</p>

        <div class="field">
          <label>用户 ID</label>
          <el-autocomplete
            v-model="userId"
            :fetch-suggestions="queryHistory"
            :trigger-on-focus="true"
            placeholder="输入企微 user_id"
            style="width:100%"
            @select="onSelect"
          />
        </div>

        <div class="field">
          <label>重定向页面</label>
          <el-select v-model="redirectPath" style="width:100%">
            <el-option label="资源卡 - 招聘队列" value="/pc/resource-card/demands" />
            <el-option label="品控卡 - 申请处理" value="/pc/quality-card/records" />
            <el-option label="固定资产" value="/pc/fixed-asset/dashboard" />
          </el-select>
        </div>

        <el-button type="primary" size="large" style="width:100%" :loading="loading" @click="login">
          登录
        </el-button>
      </template>

      <template v-else>
        <h2>无法访问</h2>
        <p class="hint">请通过企业微信工作台打开此系统</p>
        <div class="no-access-icon">⛔</div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const HISTORY_KEY = 'dev_login_history'
const MAX_HISTORY = 20

const isDev = import.meta.env.DEV
const userId = ref('ChenXiYi')
const redirectPath = ref('/pc/resource-card/demands')
const loading = ref(false)
const history = ref<string[]>([])

onMounted(() => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    history.value = raw ? JSON.parse(raw) : []
  } catch { /* ignore */ }
})

function saveHistory(val: string) {
  if (!val) return
  history.value = [val, ...history.value.filter(v => v !== val)].slice(0, MAX_HISTORY)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value))
}

function queryHistory(query: string, cb: (results: { value: string }[]) => void) {
  const q = query.trim().toLowerCase()
  const results = q
    ? history.value.filter(v => v.toLowerCase().includes(q))
    : history.value
  cb(results.map(v => ({ value: v })))
}

function onSelect() {
  // do nothing extra
}

function login() {
  loading.value = true
  saveHistory(userId.value)
  const params = new URLSearchParams({ test_user: userId.value, state: redirectPath.value })
  window.location.href = `/api/Auth/LoginByCode?${params.toString()}`
}
</script>

<style scoped>
.no-access-icon {
  text-align: center;
  font-size: 48px;
  margin: 20px 0;
}
</style>

<style scoped>
.dev-login {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background: #f0f2f5;
}
.card {
  width: 400px;
  padding: 32px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0,0,0,.08);
}
.card h2 {
  margin: 0 0 4px;
  font-size: 20px;
}
.hint {
  margin: 0 0 24px;
  color: #999;
  font-size: 13px;
}
.field {
  margin-bottom: 16px;
}
.field label {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  color: #333;
}
</style>
