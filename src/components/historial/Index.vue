<template>
  <v-container>
    <CabeceraPagina
      titulo="Historial"
      descripcion="Las operaciones que has ejecutado desde este equipo."
    >
      <template #acciones>
        <v-btn
          color="error"
          variant="text"
          prepend-icon="mdi-delete-sweep"
          :disabled="!entradas.length"
          @click="mostrarConfirmacion = true"
        >
          Vaciar historial
        </v-btn>
      </template>
    </CabeceraPagina>

    <v-card>
      <TablaHistorial
        :entradas="entradas"
        @eliminar="handleEliminar"
      />
    </v-card>

    <v-dialog
      v-model="mostrarConfirmacion"
      max-width="420"
    >
      <v-card>
        <v-card-title>Vaciar historial</v-card-title>
        <v-card-text>
          Esto eliminará las {{ entradas.length }} entradas del historial. Esta acción no se puede deshacer.
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn
            variant="text"
            @click="mostrarConfirmacion = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="error"
            @click="handleVaciar"
          >
            Vaciar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="confirmarEliminarAbierto"
      max-width="420"
    >
      <v-card>
        <v-card-title>Eliminar entrada</v-card-title>
        <v-card-text>
          ¿Confirmas que quieres eliminar esta entrada del historial? Esta acción no se puede deshacer.
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn
            variant="text"
            @click="confirmarEliminarAbierto = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="error"
            @click="handleConfirmarEliminar"
          >
            Confirmar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { storeToRefs } from "pinia";

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import { useHistorialStore } from "@/stores/historialStore";
import TablaHistorial from "./TablaHistorial.vue";

const store = useHistorialStore();
const { entradas } = storeToRefs(store);

const mostrarConfirmacion = ref(false);
const confirmarEliminarAbierto = ref(false);
const entradaAEliminarId = ref(null);

const handleEliminar = (id) => {
  entradaAEliminarId.value = id;
  confirmarEliminarAbierto.value = true;
};

const handleConfirmarEliminar = () => {
  store.eliminarEntrada(entradaAEliminarId.value);
  confirmarEliminarAbierto.value = false;
};

const handleVaciar = async () => {
  await store.vaciarHistorial();
  mostrarConfirmacion.value = false;
};

onMounted(() => {
  store.cargarHistorial();
});
</script>
