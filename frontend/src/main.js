import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { pulihkanSesi } from './stores/auth.js';
import './style.css';
import './assets/font.css';

// Cek sesi login lama dulu supaya navbar & penjaga halaman langsung benar
pulihkanSesi().finally(() => {
  createApp(App).use(router).mount('#app');
});
