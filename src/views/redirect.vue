<template>
  <div class="redirect-container">
    <div class="loader"></div>
    <p>正在适配客户端环境，请稍候...</p>
  </div>
</template>

<script setup lang="ts">
// 该页面仅作为分流守卫解析时的中间过渡容器
</script>

<style scoped>
.redirect-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background: radial-gradient(circle at center, #1b263b 0%, #0d1b2a 100%);
  color: #e0e1dd;
  font-family: system-ui, -apple-system, sans-serif;
}

.loader {
  width: 48px;
  height: 48px;
  border: 4px solid rgba(24, 144, 255, 0.1);
  border-left-color: #1890ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
