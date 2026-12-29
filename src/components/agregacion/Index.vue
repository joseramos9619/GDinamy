<template>
  <v-container>
    <CabeceraPagina
      titulo="Agregación"
      descripcion="Prueba un pipeline paso a paso sin modificar los datos."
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

        <v-alert
          v-if="isError"
          type="error"
          variant="tonal"
          class="mt-4"
        >
          {{ errorMensaje }}
        </v-alert>

        <template v-if="coleccion">
          <v-divider class="my-6" />

          <h2 class="text-subtitle-1 mb-2">
            Etapas del pipeline
          </h2>

          <div
            v-for="(etapa, indice) in etapas"
            :key="indice"
            class="d-flex ga-2 align-start mb-2"
          >
            <v-textarea
              :ref="(el) => (camposRef[indice] = el)"
              v-model="etapas[indice]"
              :label="`Etapa ${indice + 1} (JSON)`"
              placeholder="{&quot;$match&quot;: {}}"
              rows="3"
              class="fuente-datos flex-grow-1"
              :error-messages="errorEtapa(indice)"
            >
              <template #append-inner>
                <AyudaOperadoresJson
                  variante="pipeline"
                  @insertar="(snippet) => insertarEnEtapa(indice, snippet)"
                />
              </template>
            </v-textarea>

            <v-btn
              icon="mdi-delete-outline"
              variant="text"
              color="error"
              class="mt-2"
              @click="store.quitarEtapa(indice)"
            />
          </div>

          <v-btn
            variant="text"
            prepend-icon="mdi-plus"
            @click="store.agregarEtapa()"
          >
            Agregar etapa
          </v-btn>

          <v-text-field
            v-model.number="limite"
            type="number"
            label="Límite de documentos"
            hint="Entre 1 y 500 (por defecto 200)"
            persistent-hint
            class="mt-4"
            @keyup.enter="handleEjecutar"
          />

          <div class="d-flex justify-end mt-4">
            <v-btn
              color="primary"
              :disabled="!coleccion || hayEtapaInvalida"
              :loading="isLoading"
              @click="handleEjecutar"
            >
              Ejecutar
            </v-btn>
          </div>

          <v-alert
            v-if="truncado"
            type="info"
            variant="tonal"
            class="mt-4"
          >
            El resultado se truncó en {{ resultados.length }} documentos, puede haber más.
          </v-alert>

          <v-progress-linear
            v-if="isLoading"
            indeterminate
            class="mt-4"
          />

          <v-data-table
            v-else
            class="mt-4"
            :headers="headers"
            :items="resultados"
            :item-value="(item) => formatearId(item._id)"
            hide-default-footer
            :items-per-page="-1"
            no-data-text="Sin resultados para mostrar."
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
          </v-data-table>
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
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { storeToRefs } from "pinia";

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import AyudaOperadoresJson from "@/components/comunes/AyudaOperadoresJson.vue";
import SelectorContexto from "@/components/comunes/SelectorContexto.vue";
import ValorJson from "@/components/comunes/ValorJson.vue";
import { useAgregacionStore } from "@/stores/agregacionStore";
import { useConexionesStore } from "@/stores/conexionesStore";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { esJsonValido } from "@/utils/validadorJson";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const contexto = useContextoConexionStore();
const { conexionId, uri, basesDatos, baseDatos, colecciones, coleccion } = storeToRefs(contexto);

const store = useAgregacionStore();
const {
  etapas,
  limite,
  resultados,
  truncado,
  isLoading,
  isError,
  errorMensaje,
} = storeToRefs(store);

const snackbar = reactive({ abierto: false, texto: "", color: "success" });

const camposRef = ref([]);

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const errorEtapa = (indice) => {
  const texto = etapas.value[indice];
  return texto.trim() && !esJsonValido(texto) ? "JSON inválido" : "";
};

const hayEtapaInvalida = computed(() =>
  etapas.value.some((etapa) => etapa.trim() && !esJsonValido(etapa)),
);

const camposDatos = computed(() =>
  resultados.value
    .reduce((acumulado, doc) => {
      Object.keys(doc).forEach((clave) => {
        if (!acumulado.includes(clave)) acumulado.push(clave);
      });
      return acumulado;
    }, [])
    .filter((campo) => campo !== "_id"),
);

const headers = computed(() => [
  { title: "_id", key: "_id", sortable: false },
  ...camposDatos.value.map((campo) => ({ title: campo, key: campo, sortable: false })),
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

const handleEjecutar = async () => {
  const resultado = await store.ejecutar();
  snackbar.texto = resultado.success ? "Agregación ejecutada" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};

const insertarEnEtapa = (indice, snippet) => {
  const el = camposRef.value[indice];
  const texto = etapas.value[indice];
  const inicio = el?.selectionStart ?? texto.length;
  const fin = el?.selectionEnd ?? texto.length;
  etapas.value[indice] = texto.slice(0, inicio) + snippet + texto.slice(fin);
  nextTick(() => {
    el?.focus();
    el?.setSelectionRange(inicio + snippet.length, inicio + snippet.length);
  });
};

watch(
  () => coleccion.value,
  (nueva) => {
    if (nueva) {
      store.reiniciarParaNuevaColeccion();
      store.ejecutar();
    }
  },
  { immediate: true },
);

watch(
  () => etapas.value.length,
  (nuevaLongitud) => {
    camposRef.value.length = nuevaLongitud;
  },
  { flush: "post" },
);

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
