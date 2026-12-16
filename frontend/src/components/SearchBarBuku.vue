<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Cari judul buku, penulis, atau topik...',
  },
});

const emit = defineEmits(['update:modelValue', 'cari']);
const router = useRouter();
const kataKunci = ref(props.modelValue);

const submitCari = () => {
  const bersih = kataKunci.value.trim();
  emit('update:modelValue', bersih);
  emit('cari', bersih);
  router.push({
    path: '/jelajahi',
    query: bersih ? { q: bersih } : {},
  });
};
</script>

<template>
  <form class="search-box" @submit.prevent="submitCari">
    <input
      v-model="kataKunci"
      type="search"
      class="search-input"
      :placeholder="placeholder"
      aria-label="Cari buku"
    />
    <button type="submit" class="search-btn">Cari Buku</button>
  </form>
</template>

<style scoped>
.search-box {
  display: flex;
  gap: 10px;
  background: #fffdf9;
  padding: 8px;
  border-radius: 14px;
  border: 1px solid #e6dccb;
  box-shadow: 0 8px 24px rgba(36, 30, 26, 0.06);
  max-width: 560px;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  padding: 10px 14px;
  font-size: 0.95rem;
  color: #241e1a;
  outline: none;
}

.search-btn {
  background: #c86d44;
  color: #fffdf9;
  border: none;
  border-radius: 10px;
  padding: 10px 18px;
  font-weight: 600;
  cursor: pointer;
}

.search-btn:hover {
  background: #a95530;
}

@media (max-width: 560px) {
  .search-box {
    flex-direction: column;
  }
}
</style>