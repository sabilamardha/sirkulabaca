import { createRouter, createWebHistory } from 'vue-router';
import BerandaView from '../views/BerandaView.vue';
import JelajahiBukuView from '../views/JelajahiBukuView.vue';
import TukarBukuView from '../views/TukarBukuView.vue';
import DonasiBukuView from '../views/DonasiBukuView.vue';
import BookPointView from '../views/BookPointView.vue';
import LoginView from '../views/LoginView.vue';
import DashboardView from '../views/DashboardView.vue';

const routes = [
  { path: '/', name: 'beranda', component: BerandaView },
  { path: '/jelajahi', name: 'jelajahi', component: JelajahiBukuView },
  { path: '/tukar-buku', name: 'tukar', component: TukarBukuView },
  { path: '/donasi', name: 'donasi', component: DonasiBukuView },
  { path: '/book-point', name: 'book-point', component: BookPointView },
  { path: '/login', name: 'login', component: LoginView },
  { path: '/dashboard', name: 'dashboard', component: DashboardView },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

export default router;