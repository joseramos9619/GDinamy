<template>
  <div
    v-if="!mostrarSelects"
    class="d-flex align-center ga-1 mb-3"
  >
    <span class="d-flex align-center ga-1 text-body-2">
      <strong>{{ nombreConexion }}</strong>
      <v-icon
        icon="mdi-chevron-right"
        size="small"
        class="text-medium-emphasis"
      />
      <span>{{ baseDatos }}</span>
      <v-icon
        icon="mdi-chevron-right"
        size="small"
        class="text-medium-emphasis"
      />
      <span>{{ coleccion }}</span>
    </span>

    <v-btn
      icon="mdi-pencil-outline"
      variant="text"
      density="comfortable"
      size="small"
      title="Cambiar colección"
      aria-label="Cambiar colección"
      @click="editando = true"
    />
  </div>

  <template v-else>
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
        @update:model-value="handleSeleccionarColeccion"
      />
    </template>
  </template>
</template>

<script setup>
import { computed, ref, watch } from "vue";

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

const emit = defineEmits(["seleccionar-conexion", "seleccionar-base-datos", "seleccionar-coleccion"]);

const editando = ref(false);

const mostrarSelects = computed(() => editando.value || !props.coleccion);

const nombreConexion = computed(
  () => props.itemsConexiones.find((item) => item.value === props.conexionId)?.title ?? "",
);

const itemsBasesDatos = computed(() =>
  props.basesDatos.map((base) => ({ title: base.nombre, value: base.nombre })),
);

const handleSeleccionarColeccion = (valor) => {
  emit("seleccionar-coleccion", valor);
  if (valor) {
    editando.value = false;
  }
};

watch(
  () => props.coleccion,
  (valor) => {
    if (valor) {
      editando.value = false;
    }
  },
);
</script>
