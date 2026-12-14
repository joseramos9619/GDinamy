<template>
  <v-container>
    <h1 class="pagina-titulo mb-4">
      Gestión de índices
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

        <v-alert
          v-if="isError"
          type="error"
          variant="tonal"
          class="mt-4"
        >
          {{ errorMensaje }}
        </v-alert>

        <template v-if="coleccion">
          <v-progress-linear
            v-if="isLoading"
            indeterminate
            class="mt-4"
          />

          <v-data-table
            v-else
            class="mt-4"
            :headers="headers"
            :items="indices"
            item-value="nombre"
            hide-default-footer
            :items-per-page="-1"
            no-data-text="Sin índices para mostrar."
          >
            <template #[`item.claves`]="{ item }">
              {{ formatearClaves(item.claves) }}
            </template>

            <template #[`item.unico`]="{ item }">
              {{ item.unico ? "Sí" : "No" }}
            </template>

            <template #[`item.acciones`]="{ item }">
              <v-btn
                color="error"
                variant="text"
                :disabled="item.nombre === '_id_'"
                @click="handleEliminarClick(item)"
              >
                Eliminar
              </v-btn>
            </template>
          </v-data-table>

          <v-divider class="my-6" />

          <h2 class="text-subtitle-1 mb-2">
            Crear índice
          </h2>

          <v-text-field
            v-model="clavesTexto"
            label="Claves (JSON)"
            placeholder="{&quot;campo&quot;: 1}"
            class="fuente-datos"
            :error-messages="errorClaves"
          />

          <v-text-field
            v-model="nombreTexto"
            label="Nombre (opcional)"
            class="mt-2"
            @keyup.enter="handleCrearIndice"
          />

          <v-checkbox
            v-model="unico"
            label="Único"
          />

          <div class="d-flex justify-end mt-2">
            <v-btn
              color="primary"
              :disabled="!clavesTexto.trim() || !!errorClaves"
              :loading="isLoading"
              @click="handleCrearIndice"
            >
              Crear índice
            </v-btn>
          </div>
        </template>
      </v-card-text>
    </v-card>

    <v-dialog
      v-model="confirmarEliminarAbierto"
      max-width="420"
    >
      <v-card>
        <v-card-title>Eliminar índice</v-card-title>
        <v-card-text>
          ¿Confirmás eliminar el índice <strong>{{ indiceAEliminar?.nombre }}</strong>? Esta
          acción no se puede deshacer.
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
            :loading="isLoading"
            @click="handleConfirmarEliminar"
          >
            Confirmar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="snackbar.abierto"
      :color="snackbar.color"
    >
      {{ snackbar.texto }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { storeToRefs } from "pinia";

import { useConexionesStore } from "@/stores/conexionesStore";
import { useIndicesStore } from "@/stores/indicesStore";
import { esJsonValido, esObjetoJsonVacio } from "@/utils/validadorJson";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const store = useIndicesStore();
const {
  conexionId,
  uri,
  basesDatos,
  baseDatos,
  colecciones,
  coleccion,
  indices,
  clavesTexto,
  nombreTexto,
  unico,
  isLoading,
  isError,
  errorMensaje,
} = storeToRefs(store);

const snackbar = reactive({ abierto: false, texto: "", color: "success" });
const confirmarEliminarAbierto = ref(false);
const indiceAEliminar = ref(null);

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const itemsBasesDatos = computed(() =>
  basesDatos.value.map((base) => ({ title: base.nombre, value: base.nombre })),
);

const errorClaves = computed(() => {
  if (!esJsonValido(clavesTexto.value)) return "JSON inválido";
  if (esObjetoJsonVacio(clavesTexto.value)) return "Las claves del índice no pueden estar vacías";
  return "";
});

const headers = [
  { title: "Nombre", key: "nombre", sortable: false },
  { title: "Claves", key: "claves", sortable: false },
  { title: "Único", key: "unico", sortable: false },
  { title: "Acciones", key: "acciones", sortable: false, align: "end" },
];

const formatearClaves = (claves) => JSON.stringify(claves);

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

const handleCrearIndice = async () => {
  const resultado = await store.crearIndice();
  snackbar.texto = resultado.success ? "Índice creado" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};

const handleEliminarClick = (indice) => {
  indiceAEliminar.value = indice;
  confirmarEliminarAbierto.value = true;
};

const handleConfirmarEliminar = async () => {
  const resultado = await store.eliminarIndice(indiceAEliminar.value.nombre);
  confirmarEliminarAbierto.value = false;
  snackbar.texto = resultado.success ? "Índice eliminado" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
