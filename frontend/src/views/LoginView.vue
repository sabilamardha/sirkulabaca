<script setup>
import { ref, computed } from 'vue';
import { RouterLink, useRouter, useRoute } from 'vue-router';
import { login, daftar } from '../stores/auth.js';

const router = useRouter();
const route = useRoute();

const modeDaftar = ref(false);
const nama = ref('');
const email = ref('');
const password = ref('');
const pesanError = ref('');
const sedangProses = ref(false);

const judulForm = computed(() => (modeDaftar.value ? 'Sign up' : 'Sign in'));

const gantiMode = () => {
  modeDaftar.value = !modeDaftar.value;
  pesanError.value = '';
};

const handleSubmit = async () => {
  pesanError.value = '';
  sedangProses.value = true;
  try {
    if (modeDaftar.value) {
      await daftar({ nama: nama.value, email: email.value, password: password.value });
    } else {
      await login(email.value, password.value);
    }
    // kembali ke halaman yang tadi dituju (kalau ada), jika tidak ke Beranda
    const tujuan = String(route.query.next ?? '');
    router.push(tujuan.startsWith('/') && !tujuan.startsWith('//') ? tujuan : '/');
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangProses.value = false;
  }
};
</script>

<template>
  <div class="login-stage">
    <div class="login-shell">
      <!-- Dekorasi garis & bentuk geometris halus bernuansa krem/terracotta -->
      <div class="bg-shapes" aria-hidden="true">
        <span class="shape-line-v"></span>
        <span class="shape-line-h"></span>
        <span class="shape-ring"></span>
        <span class="shape-pill"></span>
      </div>

      <!-- Sisi Kiri -->
      <section class="login-left">
        <RouterLink to="/" class="top-brand-mark" aria-label="Kembali ke Beranda SirkulaBaca">
          <span class="mark-bar tall"></span>
          <span class="mark-bar short"></span>
        </RouterLink>

        <div class="left-content">
          <h1>Welcome!</h1>
          <span class="short-divider" aria-hidden="true"></span>
          <p>
            Masuk ke ruang sirkulasi buku SirkulaBaca untuk mengelola katalog, mengajukan tukar
            koleksi, dan menyalurkan donasi bacaan.
          </p>
          <RouterLink to="/jelajahi" class="btn-learn-more">Jelajahi Buku</RouterLink>
        </div>
      </section>

      <!-- Sisi Kanan: Kartu Form Sign in -->
      <section class="login-right">
        <form class="form-card-warm" @submit.prevent="handleSubmit">
          <div class="signin-head">
            <h2>{{ judulForm }}</h2>
            <span class="signin-underline" aria-hidden="true"></span>
          </div>

          <p v-if="pesanError" class="login-notice login-error" role="alert">{{ pesanError }}</p>

          <div v-if="modeDaftar" class="field-group">
            <label for="login-nama">Nama Lengkap</label>
            <input id="login-nama" v-model="nama" type="text" required minlength="2" maxlength="100" placeholder="Nama kamu" />
          </div>

          <div class="field-group">
            <label for="login-email">Email</label>
            <input id="login-email" v-model="email" type="email" required autocomplete="email" placeholder="nama@email.com" />
          </div>

          <div class="field-group">
            <label for="login-password">Password</label>
            <input
              id="login-password"
              v-model="password"
              type="password"
              required
              :minlength="modeDaftar ? 8 : undefined"
              :autocomplete="modeDaftar ? 'new-password' : 'current-password'"
              placeholder="••••••••••"
            />
            <small v-if="modeDaftar" class="hint-sandi">Minimal 8 karakter.</small>
          </div>

          <button type="submit" class="btn-submit-warm" :disabled="sedangProses">
            {{ sedangProses ? 'Memproses...' : 'Submit' }}
          </button>

          <p class="ganti-mode">
            {{ modeDaftar ? 'Sudah punya akun?' : 'Belum punya akun?' }}
            <button type="button" class="link-mode" @click="gantiMode">
              {{ modeDaftar ? 'Masuk' : 'Daftar' }}
            </button>
          </p>

          <div class="social-row" aria-label="Tautan komunitas">
            <RouterLink to="/book-point" title="Book Point" aria-label="Book Point">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v6h3v-6h3l.5-3H13v-2c0-.6.4-1 1-1z" />
              </svg>
            </RouterLink>
            <RouterLink to="/donasi" title="Donasi Buku" aria-label="Donasi Buku">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </RouterLink>
            <RouterLink to="/tukar-buku" title="Tukar Buku" aria-label="Tukar Buku">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v10M8 11h8" />
              </svg>
            </RouterLink>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<style scoped>
.login-stage {
  min-height: calc(100vh - 76px);
  padding: 28px 20px;
  background: var(--bg-krem);
  display: grid;
  place-items: center;
}

.login-shell {
  position: relative;
  width: 100%;
  max-width: 980px;
  min-height: 540px;
  border-radius: 14px;
  overflow: hidden;
  background: linear-gradient(135deg, #f8f3eb 0%, #efe7da 60%, #f5efe6 100%);
  box-shadow: 0 18px 40px rgba(31, 26, 23, 0.08);
  border: 1px solid var(--garis);
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  color: var(--teks-utama);
}

/* Dekorasi garis & bentuk geometris halus senada homepage */
.bg-shapes {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.shape-line-v {
  position: absolute;
  top: 0;
  left: 33%;
  width: 2px;
  height: 170px;
  background: rgba(200, 109, 68, 0.14);
}

.shape-line-h {
  position: absolute;
  bottom: 0;
  left: 22%;
  width: 220px;
  height: 220px;
  border-left: 14px solid rgba(200, 109, 68, 0.07);
  border-top: 14px solid rgba(200, 109, 68, 0.07);
  transform: rotate(45deg);
}

.shape-ring {
  position: absolute;
  right: -46px;
  bottom: -56px;
  width: 190px;
  height: 190px;
  border-radius: 50%;
  border: 16px solid rgba(200, 109, 68, 0.1);
}

.shape-pill {
  position: absolute;
  top: 28px;
  right: 48px;
  width: 150px;
  height: 36px;
  border-radius: 999px;
  background: rgba(200, 109, 68, 0.08);
  transform: rotate(-38deg);
}

/* Sisi kiri */
.login-left {
  position: relative;
  z-index: 2;
  padding: 36px 40px 44px 48px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.top-brand-mark {
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  width: fit-content;
}

.mark-bar {
  display: block;
  width: 6px;
  background: #c86d44;
  border-radius: 1px;
}

.mark-bar.tall {
  height: 20px;
}

.mark-bar.short {
  height: 12px;
  margin-top: 8px;
  background: #2c1b20;
}

.left-content {
  margin: auto 0;
  padding: 24px 0;
  max-width: 340px;
}

.left-content h1 {
  margin: 0 0 14px;
  font-family: var(--font-serif);
  font-size: clamp(2.1rem, 3.4vw, 2.85rem);
  font-weight: 600;
  line-height: 1.12;
  color: var(--teks-utama);
}

.short-divider {
  display: block;
  width: 34px;
  height: 2px;
  background: #c86d44;
  margin-bottom: 18px;
}

.left-content p {
  margin: 0 0 24px;
  font-size: 0.86rem;
  line-height: 1.65;
  color: var(--teks-sekunder);
}

.btn-learn-more {
  display: inline-block;
  text-decoration: none;
  font-size: 0.78rem;
  font-weight: 600;
  color: #fffdf9;
  padding: 9px 18px;
  border-radius: 999px;
  background: #c86d44;
  box-shadow: 0 8px 18px rgba(200, 109, 68, 0.22);
  transition: transform 0.2s ease, background 0.2s ease;
}

.btn-learn-more:hover {
  transform: translateY(-1px);
  background: #a95530;
}

/* Sisi kanan: kartu form terang hangat */
.login-right {
  position: relative;
  z-index: 2;
  padding: 40px 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-card-warm {
  width: 100%;
  max-width: 330px;
  padding: 36px 32px 30px;
  border-radius: 12px;
  background: rgba(255, 253, 249, 0.88);
  backdrop-filter: blur(10px);
  border: 1px solid var(--garis);
  box-shadow: 0 14px 30px rgba(31, 26, 23, 0.06);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.signin-head {
  text-align: center;
  margin-bottom: 4px;
}

.signin-head h2 {
  margin: 0 0 8px;
  font-family: var(--font-serif);
  font-size: 1.55rem;
  font-weight: 500;
  color: var(--teks-utama);
}

.signin-underline {
  display: block;
  width: 38px;
  height: 2px;
  background: #c86d44;
  margin: 0 auto;
}

.login-notice {
  margin: 0;
  font-size: 0.78rem;
  text-align: center;
  padding: 8px 12px;
  border-radius: 999px;
  background: #f3ece1;
  border: 1px solid var(--garis);
  color: var(--teks-utama);
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.field-group label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--teks-utama);
}

.field-group input {
  width: 100%;
  padding: 10px 16px;
  border-radius: 999px;
  border: 1px solid #dfd4c5;
  background: #faf7f2;
  color: var(--teks-utama);
  font-size: 0.82rem;
  outline: none;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.field-group input::placeholder {
  color: #9b8f84;
}

.field-group input:focus {
  border-color: #c86d44;
  background: #fffdf9;
}

.btn-submit-warm {
  margin-top: 8px;
  width: 100%;
  padding: 10px 18px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(90deg, #c86d44 0%, #a95530 100%);
  color: #fffdf9;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 10px 20px rgba(200, 109, 68, 0.24);
  transition: transform 0.2s ease, filter 0.2s ease;
}

.btn-submit-warm:hover {
  transform: translateY(-1px);
  filter: brightness(1.04);
}

.social-row {
  margin-top: 6px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 18px;
}

.social-row a {
  color: var(--teks-sekunder);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s ease, transform 0.2s ease;
}

.social-row a:hover {
  color: #c86d44;
  transform: translateY(-1px);
}

@media (max-width: 820px) {
  .login-shell {
    grid-template-columns: 1fr;
    min-height: auto;
  }

  .login-left {
    padding: 28px 28px 12px;
  }

  .left-content {
    padding: 16px 0 8px;
    max-width: 100%;
  }

  .login-right {
    padding: 16px 24px 36px;
  }

  .form-card-warm {
    max-width: 100%;
    padding: 28px 22px;
  }
}

.login-error {
  background: #fbe9e4;
  border-color: #e3b5a8;
  color: #8a2f18;
}

.hint-sandi {
  font-size: 0.72rem;
  color: var(--teks-utama);
  opacity: 0.7;
}

.ganti-mode {
  margin: 0;
  text-align: center;
  font-size: 0.8rem;
}

.link-mode {
  background: none;
  border: 0;
  padding: 0;
  font: inherit;
  font-weight: 700;
  color: #c86d44;
  cursor: pointer;
  text-decoration: underline;
}

.btn-submit-warm:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>