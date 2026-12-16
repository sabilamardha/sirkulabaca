import { createRouter, createWebHistory } from 'vue-router';
import BerandaView from '../views/BerandaView.vue';
import JelajahiBukuView from '../views/JelajahiBukuView.vue';
import TukarBukuView from '../views/TukarBukuView.vue';
import DonasiBukuView from '../views/DonasiBukuView.vue';
import BookPointView from '../views/BookPointView.vue';
import TentangView from '../views/TentangView.vue';
import LoginView from '../views/LoginView.vue';
import DashboardView from '../views/DashboardView.vue';
import JualBukuView from '../views/JualBukuView.vue';
import PesananView from '../views/PesananView.vue';
import AdminView from '../views/AdminView.vue';
import ChatView from '../views/ChatView.vue';
import { sudahLogin, adalahAdmin, segarkanPengguna } from '../stores/auth.js';

const routes = [
  { path: '/', name: 'beranda', component: BerandaView },
  { path: '/jelajahi', name: 'jelajahi', component: JelajahiBukuView },
  { path: '/tukar-buku', name: 'tukar', component: TukarBukuView },
  { path: '/donasi', name: 'donasi', component: DonasiBukuView },
  { path: '/book-point', name: 'book-point', component: BookPointView },
  { path: '/jual-buku', name: 'jual-buku', component: JualBukuView, meta: { wajibLogin: true } },
  { path: '/pesanan', name: 'pesanan', component: PesananView, meta: { wajibLogin: true } },
  { path: '/chat', name: 'chat', component: ChatView, meta: { wajibLogin: true } },
  { path: '/admin', name: 'admin', component: AdminView, meta: { wajibLogin: true, wajibAdmin: true } },
  { path: '/login', name: 'login', component: LoginView },
  { path: '/dashboard', name: 'dashboard', component: DashboardView, meta: { wajibLogin: true } },
  { path: '/tentang', name: 'tentang', component: TentangView },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

// Halaman bertanda wajibLogin hanya bisa dibuka setelah login
router.beforeEach((to) => {
  if (to.meta.wajibLogin && !sudahLogin.value) {
    return { name: 'login', query: { next: to.fullPath } };
  }
  // Halaman admin: user biasa dikembalikan ke beranda
  if (to.meta.wajibAdmin && !adalahAdmin.value) {
    return { name: 'beranda' };
  }
  if (to.name === 'login' && sudahLogin.value) {
    return { name: 'beranda' };
  }
});

// Setiap pindah halaman, perbarui data pengguna (supaya poin selalu terkini)
router.afterEach(() => {
  segarkanPengguna();
});

export default router;