<template>
  <v-container>
    <h1 class="pagina-titulo mb-4">
      Importación
    </h1>

    <v-card>
      <v-card-text>
        <v-select
          v-model="conexionId"
          :items="itemsConexiones"
          label="Conexión destino"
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
            v-model="coleccion"
            :items="colecciones"
            :loading="isLoading"
            :disabled="!baseDatos"
            label="Colección destino"
          />

          <v-text-field
            :model-value="archivo"
            label="Archivo a importar"
            readonly
            append-inner-icon="mdi-file-import-outline"
            class="mt-2 fuente-datos"
            @click:append-inner="store.elegirArchivo"
            @keyup.enter="puedeIniciar && handleIniciar()"
          />

          <v-select
            v-model="formato"
            :items="['json', 'csv', 'tsv']"
            label="Formato del archivo"
            class="mt-2"
          />

          <v-checkbox
            v-if="formato !== 'json'"
            v-model="conCabecera"
            label="El archivo tiene una fila de cabecera con los nombres de los campos"
          />

          <v-checkbox
            v-if="formato === 'json'"
            v-model="arregloJson"
            label="El archivo es un arreglo JSON (en vez de un documento por línea)"
          />

          <v-checkbox
            v-model="eliminarAntes"
            label="Eliminar los documentos existentes antes de importar (--drop)"
          />

          <v-alert
            v-if="isError"
            type="error"
            variant="tonal"
            class="mt-4"
          >
            {{ errorMensaje }}
          </v-alert>

          <div class="d-flex justify-end mt-4">
            <v-btn
              color="primary"
              :disabled="!puedeIniciar"
              :loading="ejecutando"
              @click="handleIniciar"
            >
              Iniciar importación
            </v-btn>
          </div>

          <ConsolaProgreso
            v-if="lineasConsola.length || ejecutando"
            class="mt-4"
            :lineas="lineasConsola"
            :ejecutando="ejecutando"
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
import { useImportacionStore } from "@/stores/importacionStore";
import { formatoBytes } from "@/utils/formatoBytes";
import ConsolaProgreso from "@/components/comunes/ConsolaProgreso.vue";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const store = useImportacionStore();
const {
  conexionId,
  uri,
  basesDatos,
  baseDatos,
  colecciones,
  coleccion,
  archivo,
  formato,
  conCabecera,
  arregloJson,
  eliminarAntes,
  isLoading,
  isError,
  errorMensaje,
  ejecutando,
  lineasConsola,
  puedeIniciar,
} = storeToRefs(store);

const snackbar = reactive({ abierto: false, texto: "", color: "success" });

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const itemsBasesDatos = computed(() =>
  basesDatos.value.map((base) => ({
    title: `${base.nombre} (${formatoBytes(base.tamanoBytes)})`,
    value: base.nombre,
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

const handleIniciar = async () => {
  const resultado = await store.iniciarImportacion();
  snackbar.texto = resultado.success ? "Importación completada" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
