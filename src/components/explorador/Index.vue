<template>
  <v-container>
    <h1 class="pagina-titulo mb-4">
      Explorador de datos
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
          <v-text-field
            v-model="filtroLocal"
            label="Filtro (JSON, opcional)"
            placeholder="{ &quot;estado&quot;: &quot;activo&quot; }"
            append-inner-icon="mdi-magnify"
            class="mt-2 fuente-datos"
            :error-messages="errorFiltro"
            @click:append-inner="handleBuscar"
            @keyup.enter="handleBuscar"
          />

          <v-alert
            v-if="isError"
            type="error"
            variant="tonal"
            class="mt-2"
          >
            {{ errorMensaje }}
          </v-alert>

          <div class="d-flex justify-space-between align-center mt-4">
            <v-btn
              color="primary"
              prepend-icon="mdi-plus"
              @click="handleNuevoDocumento"
            >
              Nuevo documento
            </v-btn>

            <div class="d-flex align-center ga-2">
              <span class="texto-paginacion">{{ textoPaginacion }}</span>
              <v-btn
                icon="mdi-chevron-left"
                variant="text"
                density="comfortable"
                :disabled="pagina === 0"
                @click="store.irAPaginaAnterior"
              />
              <v-btn
                icon="mdi-chevron-right"
                variant="text"
                density="comfortable"
                :disabled="!hayPaginaSiguiente"
                @click="store.irAPaginaSiguiente"
              />
            </div>
          </div>

          <v-progress-linear
            v-if="isLoading"
            indeterminate
            class="mt-4"
          />

          <v-list
            v-else
            class="mt-2"
          >
            <v-list-item
              v-for="doc in documentos"
              :key="formatearId(doc._id)"
              :title="`_id: ${formatearId(doc._id)}`"
              :subtitle="`${Object.keys(doc).length} campos`"
            >
              <template #append>
                <v-btn
                  variant="text"
                  prepend-icon="mdi-pencil-outline"
                  @click="handleVerDocumento(doc)"
                >
                  Ver/Editar
                </v-btn>
              </template>
            </v-list-item>

            <v-list-item v-if="!documentos.length">
              Sin documentos para mostrar.
            </v-list-item>
          </v-list>
        </template>
      </v-card-text>
    </v-card>

    <v-dialog
      v-model="dialogoAbierto"
      max-width="720"
    >
      <v-card>
        <v-card-title>
          {{ esDocumentoNuevo ? "Nuevo documento" : "Editar documento" }}
        </v-card-title>

        <v-card-text>
          <v-textarea
            v-model="bufferEditor"
            label="Documento (JSON)"
            rows="16"
            class="fuente-datos"
            :error-messages="errorBuffer"
          />

          <v-alert
            v-if="isError"
            type="error"
            variant="tonal"
            class="mt-2"
          >
            {{ errorMensaje }}
          </v-alert>
        </v-card-text>

        <v-card-actions class="justify-end">
          <v-btn
            v-if="!esDocumentoNuevo"
            color="error"
            variant="text"
            @click="handleEliminarClick"
          >
            Eliminar
          </v-btn>
          <v-btn
            variant="text"
            @click="handleCancelar"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :disabled="!!errorBuffer"
            :loading="isLoading"
            @click="handleGuardar"
          >
            Guardar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="confirmarEliminarAbierto"
      max-width="420"
    >
      <v-card>
        <v-card-title>Eliminar documento</v-card-title>
        <v-card-text>
          ¿Confirmás eliminar este documento? Esta acción no se puede deshacer.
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
import { computed, onMounted, reactive, ref, watch } from "vue";
import { storeToRefs } from "pinia";

import { useConexionesStore } from "@/stores/conexionesStore";
import { useExploradorStore } from "@/stores/exploradorStore";
import { esJsonValido } from "@/utils/validadorJson";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const store = useExploradorStore();
const {
  conexionId,
  uri,
  basesDatos,
  baseDatos,
  colecciones,
  coleccion,
  pagina,
  tamanoPagina,
  documentos,
  total,
  documentoEditando,
  esDocumentoNuevo,
  isLoading,
  isError,
  errorMensaje,
} = storeToRefs(store);

const snackbar = reactive({ abierto: false, texto: "", color: "success" });

const filtroLocal = ref("");
const bufferEditor = ref("");
const dialogoAbierto = ref(false);
const confirmarEliminarAbierto = ref(false);

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const itemsBasesDatos = computed(() =>
  basesDatos.value.map((base) => ({ title: base.nombre, value: base.nombre })),
);

const errorFiltro = computed(() => (esJsonValido(filtroLocal.value) ? "" : "JSON inválido"));
const errorBuffer = computed(() => (esJsonValido(bufferEditor.value) ? "" : "JSON inválido"));

const hayPaginaSiguiente = computed(
  () => (pagina.value + 1) * tamanoPagina.value < total.value,
);

const textoPaginacion = computed(() => {
  if (!total.value) return "Sin documentos";
  const inicio = pagina.value * tamanoPagina.value + 1;
  const fin = Math.min((pagina.value + 1) * tamanoPagina.value, total.value);
  return `Mostrando ${inicio}–${fin} de ${total.value} documentos`;
});

const formatearId = (id) => {
  if (id && typeof id === "object" && "$oid" in id) return id.$oid;
  if (id && typeof id === "object") return JSON.stringify(id);
  return String(id);
};

const handleSeleccionarConexion = (id) => {
  const perfil = perfiles.value.find((p) => p.id === id);
  if (perfil) store.seleccionarConexion(perfil);
  store.cargarBasesDatos();
};

const handleSeleccionarBaseDatos = (nombreBase) => {
  store.seleccionarBaseDatos(nombreBase);
};

const handleSeleccionarColeccion = (nombreColeccion) => {
  filtroLocal.value = "";
  store.seleccionarColeccion(nombreColeccion);
};

const handleBuscar = () => {
  store.cambiarFiltro(filtroLocal.value);
};

const handleNuevoDocumento = () => {
  store.abrirDocumentoNuevo();
  bufferEditor.value = documentoEditando.value;
  dialogoAbierto.value = true;
};

const handleVerDocumento = (doc) => {
  store.abrirDocumentoExistente(doc);
  bufferEditor.value = documentoEditando.value;
  dialogoAbierto.value = true;
};

const handleCancelar = () => {
  dialogoAbierto.value = false;
};

const handleGuardar = async () => {
  store.documentoEditando = bufferEditor.value;
  const resultado = await store.guardarDocumentoEditando();
  if (resultado.success) {
    dialogoAbierto.value = false;
    snackbar.texto = "Documento guardado";
    snackbar.color = "success";
  } else {
    snackbar.texto = resultado.error;
    snackbar.color = "error";
  }
  snackbar.abierto = true;
};

const handleEliminarClick = () => {
  confirmarEliminarAbierto.value = true;
};

const handleConfirmarEliminar = async () => {
  const doc = store.documentoOriginal;
  const resultado = await store.eliminarDocumento(doc);
  confirmarEliminarAbierto.value = false;
  if (resultado.success) {
    dialogoAbierto.value = false;
    snackbar.texto = "Documento eliminado";
    snackbar.color = "success";
  } else {
    snackbar.texto = resultado.error;
    snackbar.color = "error";
  }
  snackbar.abierto = true;
};

watch(dialogoAbierto, (abierto) => {
  if (!abierto) {
    store.cerrarDocumento();
    confirmarEliminarAbierto.value = false;
    bufferEditor.value = "";
  }
});

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>

<style scoped>
.texto-paginacion {
  font-size: 0.85rem;
  color: rgba(0, 0, 0, 0.6);
}
</style>
