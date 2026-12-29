<template>
  <template v-if="!esObjeto">
    {{ valor }}
  </template>

  <div v-else>
    <v-btn
      variant="text"
      density="compact"
      size="small"
      class="px-1 text-none valor-json-boton"
      :append-icon="expandido ? 'mdi-chevron-up' : 'mdi-chevron-down'"
      @click="expandido = !expandido"
    >
      {{ previsualizacion }}
    </v-btn>

    <pre
      v-if="expandido"
      class="fuente-datos valor-json-contenido"
    >{{ jsonCompleto }}</pre>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";

const props = defineProps({
  valor: { type: null, default: undefined },
});

const expandido = ref(false);

const esObjeto = computed(() => !!(props.valor && typeof props.valor === "object"));

const previsualizacion = computed(() => {
  if (Array.isArray(props.valor)) {
    const cantidad = props.valor.length;
    return `[ ${cantidad} elemento${cantidad === 1 ? "" : "s"} ]`;
  }

  const cantidad = Object.keys(props.valor).length;
  return `{ ${cantidad} campo${cantidad === 1 ? "" : "s"} }`;
});

const jsonCompleto = computed(() => JSON.stringify(props.valor, null, 2));
</script>

<style scoped>
.valor-json-boton {
  font-style: italic;
}

.valor-json-contenido {
  margin: 4px 0 0;
  padding: 8px;
  max-width: 100%;
  overflow-x: auto;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  background: rgb(var(--v-theme-background));
  border-radius: 4px;
}
</style>
