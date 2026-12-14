<template>
  <v-container>
    <h1 class="pagina-titulo mb-4">
      Explorador de esquema
    </h1>

    <v-card>
      <v-card-text>
        <v-select
          v-model="conexionId"
          :items="itemsConexiones"
          label="Conexión"
          @update:model-value="handleSeleccionarConexion"
        />

        <template v-if="uri">
          <v-select
            :model-value="baseDatos"
            :items="itemsBasesDatos"
            :loading="isLoading"
            label="Base de datos"
            @update:model-value="handleSeleccionarBaseDatos"
          />

          <v-select
            :model-value="coleccion"
            :items="colecciones"
            :loading="isLoading"
            :disabled="!baseDatos"
            label="Colección"
            @update:model-value="handleSeleccionarColeccion"
          />
        </template>

        <template v-if="coleccion">
          <div class="d-flex align-center ga-2 mt-2">
            <v-text-field
              v-model.number="tamanoMuestra"
              type="number"
              min="1"
              label="Tamaño de muestra"
              class="fuente-datos"
              style="max-width: 220px"
              hide-details
              @keyup.enter="handleAnalizar"
            />
            <v-btn
              icon="mdi-refresh"
              variant="text"
              :loading="isLoading"
              @click="handleAnalizar"
            />
          </div>

          <p class="texto-paginacion mt-2">
            Muestra de {{ documentosMuestreados }} documento{{ documentosMuestreados === 1 ? "" : "s" }}
          </p>

          <v-alert
            v-if="isError"
            type="error"
            variant="tonal"
            class="mt-2"
          >
            {{ errorMensaje }}
          </v-alert>

          <v-progress-linear
            v-if="isLoading"
            indeterminate
            class="mt-4"
          />

          <v-data-table
            v-else
            class="mt-2"
            :headers="headers"
            :items="filasTabla"
            item-value="nombre"
            hide-default-footer
            :items-per-page="-1"
            no-data-text="Sin campos para mostrar."
          />
        </template>
      </v-card-text>
    </v-card>

    <v-snackbar
      v-model="snackbar.abierto"
      :color="snackbar.color"
    >
      {{ snackbar.texto }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { computed, onMounted, reactive } from "vue";
import { storeToRefs } from "pinia";

import { useConexionesStore } from "@/stores/conexionesStore";
import { useEsquemaStore } from "@/stores/esquemaStore";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const store = useEsquemaStore();
const {
  conexionId,
  uri,
  basesDatos,
  baseDatos,
  colecciones,
  coleccion,
  tamanoMuestra,
  campos,
  documentosMuestreados,
  isLoading,
  isError,
  errorMensaje,
} = storeToRefs(store);

const snackbar = reactive({ abierto: false, texto: "", color: "success" });

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const itemsBasesDatos = computed(() =>
  basesDatos.value.map((base) => ({ title: base.nombre, value: base.nombre })),
);

const headers = [
  { title: "Campo", key: "nombre", sortable: false },
  { title: "Tipo(s)", key: "tiposTexto", sortable: false },
  { title: "% presente", key: "porcentajePresente", sortable: false },
  { title: "% nulos", key: "porcentajeNulos", sortable: false },
];

const formatearPorcentaje = (parte, total) => {
  if (!total) return "0%";
  return `${Math.round((parte / total) * 100)}%`;
};

const filasTabla = computed(() =>
  campos.value.map((campo) => ({
    nombre: campo.nombre,
    tiposTexto: campo.tipos
      .map((tipo) => `${tipo.tipo} (${formatearPorcentaje(tipo.conteo, campo.presentes)})`)
      .join(", "),
    porcentajePresente: formatearPorcentaje(campo.presentes, documentosMuestreados.value),
    porcentajeNulos: formatearPorcentaje(campo.nulos, campo.presentes),
  })),
);

const handleSeleccionarConexion = (id) => {
  const perfil = perfiles.value.find((p) => p.id === id);
  if (perfil) store.seleccionarConexion(perfil);
  store.cargarBasesDatos();
};

const handleSeleccionarBaseDatos = (nombreBase) => {
  store.seleccionarBaseDatos(nombreBase);
};

const handleSeleccionarColeccion = (nombreColeccion) => {
  store.seleccionarColeccion(nombreColeccion);
};

const handleAnalizar = async () => {
  const resultado = await store.analizar();
  snackbar.texto = resultado.success ? "Esquema analizado" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
