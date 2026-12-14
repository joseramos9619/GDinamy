<template>
  <v-select
    :model-value="conexionId"
    :items="itemsConexiones"
    label="Conexión"
    @update:model-value="$emit('seleccionar-conexion', $event)"
  />

  <template v-if="uri">
    <v-select
      :model-value="baseDatos"
      :items="itemsBasesDatos"
      :loading="loading"
      label="Base de datos"
      @update:model-value="$emit('seleccionar-base-datos', $event)"
    />

    <v-select
      :model-value="coleccion"
      :items="colecciones"
      :loading="loading"
      :disabled="!baseDatos"
      label="Colección"
      @update:model-value="$emit('seleccionar-coleccion', $event)"
    />
  </template>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  conexionId: { type: String, default: null },
  uri: { type: String, default: "" },
  basesDatos: { type: Array, default: () => [] },
  baseDatos: { type: String, default: null },
  colecciones: { type: Array, default: () => [] },
  coleccion: { type: String, default: null },
  loading: { type: Boolean, default: false },
  itemsConexiones: { type: Array, default: () => [] },
});

defineEmits(["seleccionar-conexion", "seleccionar-base-datos", "seleccionar-coleccion"]);

const itemsBasesDatos = computed(() =>
  props.basesDatos.map((base) => ({ title: base.nombre, value: base.nombre })),
);
</script>
