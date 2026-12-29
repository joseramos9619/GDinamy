<template>
  <v-container>
    <CabeceraPagina
      titulo="Explorador de esquema"
      descripcion="Descubre los campos y tipos de una colección a partir de una muestra."
    />

    <v-card>
      <v-card-text>
        <SelectorContexto
          :conexion-id="conexionId"
          :uri="uri"
          :bases-datos="basesDatos"
          :base-datos="baseDatos"
          :colecciones="colecciones"
          :coleccion="coleccion"
          :loading="contexto.isLoading"
          :items-conexiones="itemsConexiones"
          @seleccionar-conexion="handleSeleccionarConexion"
          @seleccionar-base-datos="handleSeleccionarBaseDatos"
          @seleccionar-coleccion="handleSeleccionarColeccion"
        />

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
import { computed, onMounted, reactive, watch } from "vue";
import { storeToRefs } from "pinia";

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import SelectorContexto from "@/components/comunes/SelectorContexto.vue";
import { useConexionesStore } from "@/stores/conexionesStore";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { useEsquemaStore } from "@/stores/esquemaStore";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const contexto = useContextoConexionStore();
const { conexionId, uri, basesDatos, baseDatos, colecciones, coleccion } = storeToRefs(contexto);

const store = useEsquemaStore();
const {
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
  if (perfil) contexto.seleccionarConexion(perfil);
  contexto.cargarBasesDatos();
};

const handleSeleccionarBaseDatos = (nombreBase) => {
  contexto.seleccionarBaseDatos(nombreBase);
};

const handleSeleccionarColeccion = (nombreColeccion) => {
  contexto.seleccionarColeccion(nombreColeccion);
};

const handleAnalizar = async () => {
  const resultado = await store.analizar();
  snackbar.texto = resultado.success ? "Esquema analizado" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};

watch(
  () => coleccion.value,
  (nueva) => {
    if (nueva) {
      store.reiniciarParaNuevaColeccion();
      store.analizar();
    }
  },
  { immediate: true },
);

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
