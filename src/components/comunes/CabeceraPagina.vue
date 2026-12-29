<template>
  <header class="cabecera">
    <div>
      <h1 class="pagina-titulo">
        {{ titulo }}
      </h1>
      <p class="cabecera__descripcion">
        {{ descripcion }}
      </p>
    </div>
    <slot name="acciones" />
  </header>
</template>

<script setup>
defineProps({
  titulo: { type: String, required: true },
  descripcion: { type: String, required: true },
});
</script>

<style scoped>
.cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.cabecera__descripcion {
  max-width: 62ch;
  margin: 4px 0 0;
  color: rgba(var(--v-theme-on-background), 0.88);
}
</style>
