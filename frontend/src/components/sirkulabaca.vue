<script setup>
import { ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { sudahLogin, penggunaSaatIni, adalahAdmin, logout } from '../stores/auth.js';
import logoSirkula from '../assets/logo-sirkulabaca.jpg';
import NotifikasiBell from './NotifikasiBell.vue';

const router = useRouter();
const sedangKeluar = ref(false);

const keluar = async () => {
  if (sedangKeluar.value) return;
  sedangKeluar.value = true;
  try {
    await logout();
    await router.push('/');
  } finally {
    sedangKeluar.value = false;
  }
};
</script>

<template>
  <header class="navbar-sirkula">
    <div class="navbar-inner">
      <RouterLink to="/" class="brand-logo">
        <img :src="logoSirkula" alt="Logo SirkulaBaca" class="brand-logo-img" />
        <div>
          <span class="brand-name">SirkulaBaca</span>
        </div>
      </RouterLink>

      <nav class="nav-links" aria-label="Navigasi Utama">
        <RouterLink to="/" class="nav-link">Beranda</RouterLink>
        <RouterLink to="/jelajahi" class="nav-link">Jelajahi Buku</RouterLink>
        <RouterLink to="/jual-buku" class="nav-link">Jual Buku</RouterLink>
        <RouterLink to="/tukar-buku" class="nav-link">Tukar Buku</RouterLink>
        <RouterLink to="/donasi" class="nav-link">Donasi</RouterLink>
        <RouterLink to="/book-point" class="nav-link">Book Point</RouterLink>
        <RouterLink v-if="!sudahLogin" to="/tentang" class="nav-link">Tim</RouterLink>
      </nav>

      <div v-if="sudahLogin" class="akun-area">
        <RouterLink to="/pesanan" class="akun-tautan">Pesanan</RouterLink>
        <RouterLink to="/chat" class="akun-tautan">Chat</RouterLink>
        <NotifikasiBell />
        <RouterLink v-if="adalahAdmin" to="/admin" class="akun-tautan">Admin</RouterLink>
        <RouterLink to="/dashboard" class="akun-nama">
          {{ penggunaSaatIni.nama }}
          <span class="akun-poin">{{ penggunaSaatIni.poin }} poin</span>
        </RouterLink>
        <button
          type="button"
          class="btn-login"
          :disabled="sedangKeluar"
          @click="keluar"
        >
          {{ sedangKeluar ? 'Keluar...' : 'Logout' }}
        </button>
      </div>
      <RouterLink v-else to="/login" class="btn-login">Login</RouterLink>
    </div>
  </header>
</template>

<style scoped>
.navbar-sirkula {
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(255, 253, 249, 0.95);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid #e6dccb;
}

.navbar-inner {
  max-width: 1160px;
  margin: 0 auto;
  padding: 14px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: #241e1a;
}

.brand-logo-img {
  width: 40px;
  height: 40px;
  object-fit: contain;
  border-radius: 8px;
  display: block;
}

.brand-name {
  display: block;
  font-family: 'Fraunces', Georgia, serif;
  font-weight: 700;
  font-size: 1.15rem;
  line-height: 1.1;
}

.brand-sub {
  display: block;
  font-size: 0.72rem;
  color: #6b5e53;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.nav-link {
  text-decoration: none;
  color: #241e1a;
  font-weight: 500;
  font-size: 0.92rem;
}

.nav-link.router-link-active {
  color: #c86d44;
  font-weight: 700;
}

.btn-login {
  text-decoration: none;
  background: #c86d44;
  color: #fffdf9;
  padding: 8px 16px;
  border-radius: 9px;
  font-weight: 600;
  font-size: 0.88rem;
}

.btn-login:hover {
  background: #a95530;
}

.btn-login:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.akun-area {
  display: flex;
  align-items: center;
  gap: 12px;
}

.akun-poin {
  margin-left: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #f8ede6;
  color: #a95530;
  font-size: 0.72rem;
  font-weight: 700;
}

.akun-tautan {
  font-size: 0.86rem;
  color: #241e1a;
  text-decoration: none;
}

.akun-tautan:hover {
  text-decoration: underline;
}

.akun-nama {
  font-weight: 600;
  color: #241e1a;
  text-decoration: none;
}

.akun-area .btn-login {
  cursor: pointer;
  border: 0;
  font-family: inherit;
}
</style>