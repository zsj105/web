import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';

// 引入 PC 端 UI 组件库 Element Plus
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';

// 引入移动端 UI 组件库 Vant
import Vant from 'vant';
import 'vant/lib/index.css';

// 引入全局主题与自适应样式系统
import '@/styles/theme.css';
import '@/styles/index.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);
app.use(ElementPlus);
app.use(Vant);

app.mount('#app');
