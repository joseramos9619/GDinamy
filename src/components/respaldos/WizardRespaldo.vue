<template>
  <v-card>
    <v-stepper
      v-model="paso"
      editable
      flat
      :disabled="ejecutando"
      :items="itemsPasos"
    >
      <template #item.1>
        <v-select
          v-model="conexionId"
          :items="itemsConexiones"
          label="Conexión"
          @update:model-value="handleSeleccionarConexion"
          @keyup.enter="avanzarOFinalizar"
        />
      </template>

      <template #item.2>
        <v-btn-toggle
          v-model="tipo"
          mandatory
          class="mb-4"
          @update:model-value="handleCambiarTipo"
        >
          <v-btn value="completo">
            Completo
          </v-btn>
          <v-btn value="parcial">
            Parcial
          </v-btn>
        </v-btn-toggle>

        <SelectorBaseDatos
          :bases-datos="basesDatos"
          :model-value="baseDatos"
          :cargando="isLoading"
          @update:model-value="handleSeleccionarBase"
          @keyup.enter="avanzarOFinalizar"
        />

        <SelectorColecciones
          v-if="tipo === 'parcial' && baseDatos"
          :colecciones="seleccionColecciones"
          class="mt-4"
          @toggle="store.toggleColeccion"
          @query="store.setQueryColeccion"
        />
      </template>

      <template #item.3>
        <v-text-field
          :model-value="destino"
          label="Carpeta destino"
          readonly
          append-inner-icon="mdi-folder-open"
          class="fuente-datos"
          @click:append-inner="store.elegirDestino"
          @keyup.enter="avanzarOFinalizar"
        />

        <div class="mb-4">
          <p>
            <strong>Conexión:</strong> {{ resumenConexion }}
          </p>
          <p>
            <strong>Tipo:</strong> {{ tipo === "parcial" ? "Parcial" : "Completo" }}
          </p>
          <p>
            <strong>Base de datos:</strong> {{ baseDatos || "Todas" }}
          </p>
          <p v-if="tipo === 'parcial'">
            <strong>Colecciones:</strong> {{ resumenColecciones.join(", ") || "Ninguna" }}
          </p>
        </div>

        <v-alert
          v-if="isError"
          type="error"
          variant="tonal"
          class="mb-4"
        >
          {{ errorMensaje }}
        </v-alert>

        <ConsolaProgreso
          v-if="lineasConsola.length || ejecutando"
          class="mb-4"
          :lineas="lineasConsola"
          :ejecutando="ejecutando"
        />
      </template>

      <template #actions>
        <div class="d-flex justify-space-between px-6 pb-6">
          <v-btn
            variant="text"
            :disabled="ejecutando || esPrimerPaso"
            @click="irAPasoAnterior"
          >
            Anterior
          </v-btn>

          <v-btn
            v-if="!esUltimoPaso"
            color="primary"
            :disabled="ejecutando || !validoPasoActual"
            @click="irASiguientePaso"
          >
            Siguiente
          </v-btn>
          <v-btn
            v-else
            color="primary"
            :disabled="!puedeIniciar"
            :loading="ejecutando"
            @click="handleIniciar"
          >
            Iniciar respaldo
          </v-btn>
        </div>
      </template>
    </v-stepper>
  </v-card>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { storeToRefs } from "pinia";

import { useConexionesStore } from "@/stores/conexionesStore";
import { useRespaldosStore } from "@/stores/respaldos";
import ConsolaProgreso from "@/components/comunes/ConsolaProgreso.vue";
import SelectorBaseDatos from "./SelectorBaseDatos.vue";
import SelectorColecciones from "./SelectorColecciones.vue";

const PASOS = [
  { value: 1, title: "Conexión" },
  { value: 2, title: "Alcance" },
  { value: 3, title: "Destino y confirmación" },
];

const emit = defineEmits(["finalizado"]);

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const store = useRespaldosStore();
const {
  conexionId,
  uri,
  tipo,
  basesDatos,
  baseDatos,
  seleccionColecciones,
  destino,
  isLoading,
  isError,
  errorMensaje,
  ejecutando,
  lineasConsola,
} = storeToRefs(store);

const paso = ref(1);

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const resumenConexion = computed(
  () => perfiles.value.find((perfil) => perfil.id === conexionId.value)?.nombre || "",
);

const resumenColecciones = computed(() =>
  seleccionColecciones.value.filter((c) => c.seleccionada).map((c) => c.nombre),
);

const esPrimerPaso = computed(() => paso.value === 1);
const esUltimoPaso = computed(() => paso.value === PASOS.length);

const pasoValidoPara = (valor) => {
  if (valor === 1) return !!uri.value;
  if (valor === 2) {
    if (tipo.value === "parcial") {
      return !!baseDatos.value && seleccionColecciones.value.some((c) => c.seleccionada);
    }
    return true;
  }
  return true;
};

const validoPasoActual = computed(() => pasoValidoPara(paso.value));

const headerDeshabilitado = (valor) => {
  if (ejecutando.value) return true;
  if (valor <= paso.value) return false;
  if (valor === paso.value + 1) return !pasoValidoPara(paso.value);
  return true;
};

const itemsPasos = computed(() =>
  PASOS.map((p) => ({
    title: p.title,
    value: p.value,
    props: { disabled: headerDeshabilitado(p.value) },
  })),
);

const puedeIniciar = computed(() => {
  if (!uri.value || !destino.value || ejecutando.value) return false;
  if (tipo.value === "parcial") {
    return !!baseDatos.value && seleccionColecciones.value.some((c) => c.seleccionada);
  }
  return true;
});

const irAPasoAnterior = () => {
  if (ejecutando.value || esPrimerPaso.value) return;
  paso.value -= 1;
};

const irASiguientePaso = () => {
  if (ejecutando.value || esUltimoPaso.value || !validoPasoActual.value) return;
  paso.value += 1;
};

const avanzarOFinalizar = () => {
  if (ejecutando.value) return;
  if (esUltimoPaso.value) {
    if (puedeIniciar.value) handleIniciar();
    return;
  }
  irASiguientePaso();
};

const handleSeleccionarConexion = (id) => {
  const perfil = perfiles.value.find((p) => p.id === id);
  if (perfil) store.seleccionarConexion(perfil);
  store.cargarBasesDatos();
};

const handleCambiarTipo = () => {
  baseDatos.value = null;
};

const handleSeleccionarBase = (nombreBase) => {
  store.seleccionarBaseDatos(nombreBase);
};

const handleIniciar = async () => {
  const resultado = await store.iniciarRespaldo();
  emit("finalizado", resultado);
};

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
