<script setup>
import NavbarSirkula from './components/sirkulabaca.vue';
import AppFooter from './components/AppFooter.vue';
</script>

<template>
  <div class="app-shell">
    <NavbarSirkula />
    <main class="main-content">
      <RouterView />
    </main>
    <AppFooter />
  </div>
</template>