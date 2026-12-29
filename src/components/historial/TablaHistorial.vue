<template>
  <v-data-table
    :items="entradas"
    :headers="headers"
    item-value="id"
  >
    <template #item.operacion="{ item }">
      <div>{{ OPERACIONES[item.operacion] ?? item.operacion }}</div>
      <div class="text-caption text-medium-emphasis">
        {{ textoTipo(item) }}
      </div>
    </template>
    <template #item.ruta="{ item }">
      <span
        class="historial__ruta fuente-datos text-caption"
        :title="item.ruta"
      >{{ item.ruta }}</span>
    </template>
    <template #item.fecha="{ item }">
      <span class="text-no-wrap">{{ formatoFecha(item.fecha) }}</span>
    </template>
    <template #item.duracionMs="{ item }">
      {{ formatoDuracion(item.duracionMs) }}
    </template>
    <template #item.estado="{ item }">
      <EstadoChip
        :estado="item.estado === 'exito' ? 'exito' : 'error'"
        :texto="item.estado === 'exito' ? 'Éxito' : 'Error'"
      />
    </template>
    <template #item.acciones="{ item }">
      <v-btn
        icon="mdi-delete"
        variant="text"
        size="small"
        title="Eliminar entrada"
        aria-label="Eliminar entrada"
        @click="emit('eliminar', item.id)"
      />
    </template>
  </v-data-table>
</template>

<script setup>
import EstadoChip from "@/components/comunes/EstadoChip.vue";
import { formatoDuracion, formatoFecha } from "@/utils/formatoFecha";

defineProps({
  entradas: { type: Array, default: () => [] },
});

const emit = defineEmits(["eliminar"]);

const OPERACIONES = {
  respaldo: "Respaldo",
  restauracion: "Restauración",
  importacion: "Importación",
  exportacion: "Exportación",
};

const headers = [
  { title: "Fecha", key: "fecha" },
  { title: "Operación", key: "operacion" },
  { title: "Base de datos", key: "baseDatos", nowrap: true },
  { title: "Ruta", key: "ruta" },
  { title: "Duración", key: "duracionMs" },
  { title: "Estado", key: "estado" },
  { title: "", key: "acciones", sortable: false, align: "end" },
];

function textoTipo(item) {
  if (item.operacion === "importacion" || item.operacion === "exportacion") {
    return item.tipo?.toUpperCase() ?? "";
  }
  return item.tipo === "completo" ? "Completo" : "Parcial";
}
</script>

<style scoped>
.historial__ruta {
  display: block;
  max-width: 170px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.v-data-table__td),
:deep(.v-data-table__th) {
  padding-inline: 12px !important;
}
</style>
