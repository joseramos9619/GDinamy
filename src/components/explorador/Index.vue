<template>
  <v-container>
    <CabeceraPagina
      titulo="Explorador de datos"
      descripcion="Busca documentos de una colección, edítalos, créalos o elimínalos."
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
          <div class="d-flex align-center ga-1 mt-2">
            <v-text-field
              ref="filtroRef"
              v-model="filtroLocal"
              label="Filtro (JSON, opcional)"
              placeholder="{ &quot;estado&quot;: &quot;activo&quot; }"
              append-inner-icon="mdi-magnify"
              class="fuente-datos flex-grow-1"
              :error-messages="errorFiltro"
              @click:append-inner="handleBuscar"
              @keyup.enter="handleBuscar"
            />
            <AyudaOperadoresJson
              variante="filtro"
              @insertar="insertarEnFiltro"
            />
          </div>

          <div class="d-flex flex-wrap ga-2 align-center mt-2">
            <v-text-field
              v-model="proyeccionLocal"
              label="Campos a mostrar (opcional)"
              placeholder="nombre, email, estado"
              append-inner-icon="mdi-magnify"
              class="fuente-datos explorador__campos"
              hide-details
              @click:append-inner="handleCambiarProyeccion"
              @keyup.enter="handleCambiarProyeccion"
            />

            <v-text-field
              v-model="ordenCampoLocal"
              label="Ordenar por (opcional)"
              placeholder="_id"
              class="fuente-datos explorador__orden"
              hide-details
              @keyup.enter="handleCambiarOrden"
              @blur="handleCambiarOrden"
            />

            <v-btn-toggle
              v-model="ordenAscendenteLocal"
              mandatory
              color="primary"
              density="comfortable"
              @update:model-value="handleCambiarOrden"
            >
              <v-btn
                :value="true"
                icon="mdi-sort-ascending"
              />
              <v-btn
                :value="false"
                icon="mdi-sort-descending"
              />
            </v-btn-toggle>
          </div>

          <v-alert
            v-if="isError"
            type="error"
            variant="tonal"
            class="mt-2"
          >
            {{ errorMensaje }}
          </v-alert>

          <div class="d-flex flex-wrap justify-space-between align-center ga-2 mt-4">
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

          <v-data-table
            v-else
            class="mt-2"
            :headers="headers"
            :items="documentos"
            :item-value="(item) => formatearId(item._id)"
            hide-default-footer
            :items-per-page="-1"
            no-data-text="Sin documentos para mostrar."
          >
            <template #[`item._id`]="{ item }">
              {{ formatearId(item._id) }}
            </template>

            <template
              v-for="campo in camposDatos"
              :key="campo"
              #[`item.${campo}`]="{ item }"
            >
              <ValorJson :valor="item[campo]" />
            </template>

            <template #[`item.acciones`]="{ item }">
              <v-btn
                variant="text"
                prepend-icon="mdi-pencil-outline"
                @click="handleVerDocumento(item)"
              >
                Ver/Editar
              </v-btn>
            </template>
          </v-data-table>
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
          ¿Confirmas que quieres eliminar este documento? Esta acción no se puede deshacer.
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
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { storeToRefs } from "pinia";

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import AyudaOperadoresJson from "@/components/comunes/AyudaOperadoresJson.vue";
import SelectorContexto from "@/components/comunes/SelectorContexto.vue";
import ValorJson from "@/components/comunes/ValorJson.vue";
import { useConexionesStore } from "@/stores/conexionesStore";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { useExploradorStore } from "@/stores/explorador";
import { esJsonValido } from "@/utils/validadorJson";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const contexto = useContextoConexionStore();
const { conexionId, uri, basesDatos, baseDatos, colecciones, coleccion } = storeToRefs(contexto);

const store = useExploradorStore();
const {
  proyeccionTexto,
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

const filtroRef = ref(null);
const filtroLocal = ref("");
const proyeccionLocal = ref("");
const ordenCampoLocal = ref("");
const ordenAscendenteLocal = ref(true);
const bufferEditor = ref("");
const dialogoAbierto = ref(false);
const confirmarEliminarAbierto = ref(false);

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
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

const camposProyeccion = computed(() =>
  proyeccionTexto.value
    .split(",")
    .map((campo) => campo.trim())
    .filter(Boolean),
);

const camposDatos = computed(() => {
  const campos = camposProyeccion.value.length
    ? [...camposProyeccion.value]
    : documentos.value.reduce((acumulado, doc) => {
        Object.keys(doc).forEach((clave) => {
          if (!acumulado.includes(clave)) acumulado.push(clave);
        });
        return acumulado;
      }, []);

  return campos.filter((campo) => campo !== "_id");
});

const headers = computed(() => [
  { title: "_id", key: "_id", sortable: false },
  ...camposDatos.value.map((campo) => ({ title: campo, key: campo, sortable: false })),
  { title: "Acciones", key: "acciones", sortable: false, align: "end" },
]);

const formatearId = (id) => {
  if (id && typeof id === "object" && "$oid" in id) return id.$oid;
  if (id && typeof id === "object") return JSON.stringify(id);
  return String(id);
};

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

const handleBuscar = () => {
  store.cambiarFiltro(filtroLocal.value);
};

const insertarEnFiltro = (snippet) => {
  const el = filtroRef.value;
  const texto = filtroLocal.value;
  const inicio = el?.selectionStart ?? texto.length;
  const fin = el?.selectionEnd ?? texto.length;
  filtroLocal.value = texto.slice(0, inicio) + snippet + texto.slice(fin);
  nextTick(() => {
    el?.focus();
    el?.setSelectionRange(inicio + snippet.length, inicio + snippet.length);
  });
};

const handleCambiarProyeccion = () => {
  store.cambiarProyeccion(proyeccionLocal.value);
};

const handleCambiarOrden = () => {
  store.cambiarOrden(ordenCampoLocal.value, ordenAscendenteLocal.value);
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
  const resultado = await store.guardarDocumentoEditando(bufferEditor.value);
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

watch(
  () => coleccion.value,
  (nueva) => {
    if (nueva) {
      store.reiniciarParaNuevaColeccion();
      filtroLocal.value = "";
      proyeccionLocal.value = "";
      ordenCampoLocal.value = "";
      ordenAscendenteLocal.value = true;
      store.buscar();
    }
  },
  { immediate: true },
);

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>

<style scoped>
.explorador__campos {
  flex: 2 1 200px;
}

.explorador__orden {
  flex: 1 1 150px;
}

.texto-paginacion {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), 0.74);
}
</style>
