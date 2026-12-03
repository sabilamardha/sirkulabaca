<script setup>
import NavbarSirkula from './components/sirkulabaca.vue';
</script>

<template>
  <div class="app-shell">
    <NavbarSirkula />
    <main class="main-content">
      <RouterView />
    </main>
  </div>
</template>