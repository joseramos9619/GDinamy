<template>
  <v-container>
    <CabeceraPagina
      titulo="Restauración"
      descripcion="Devuelve a MongoDB los datos de una carpeta de respaldo."
    />

    <FlujoDatos
      :origen="extremoArchivo"
      :destino="extremoBase"
      :estado="estado"
    />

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
            label="Conexión destino"
            @update:model-value="handleSeleccionarConexion"
            @keyup.enter="avanzarOFinalizar"
          />
        </template>

        <template #item.2>
          <SelectorOrigenRestore
            :model-value="origen"
            @elegir="store.elegirOrigen"
            @keyup.enter="avanzarOFinalizar"
          />
        </template>

        <template #item.3>
          <RenombrarBaseDatos
            v-model:base-datos-origen="baseDatosOrigen"
            v-model:restaurar-como="restaurarComo"
            @enter="avanzarOFinalizar"
          />

          <SelectorColeccionesRestore
            :model-value="espaciosNombresTexto"
            :eliminar-antes="eliminarAntes"
            @update:model-value="(valor) => (espaciosNombresTexto = valor)"
            @update:eliminar-antes="(valor) => (eliminarAntes = valor)"
          />
        </template>

        <template #item.4>
          <div class="mb-4">
            <p>
              <strong>Conexión destino:</strong> {{ resumenConexion }}
            </p>
            <p>
              <strong>Origen:</strong> {{ origen }}
            </p>
            <p>
              <strong>Renombrar:</strong> {{ resumenRenombre }}
            </p>
            <p>
              <strong>Espacios de nombres:</strong> {{ espaciosNombresTexto.trim() || "Todos" }}
            </p>
            <p>
              <strong>Eliminar antes (--drop):</strong> {{ eliminarAntes ? "Sí" : "No" }}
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
              Iniciar restauración
            </v-btn>
          </div>
        </template>
      </v-stepper>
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
import { computed, onMounted, reactive, ref } from "vue";
import { storeToRefs } from "pinia";

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import FlujoDatos from "@/components/comunes/FlujoDatos.vue";
import { estadoFlujo, nombreDeRuta } from "@/utils/flujo";
import { useConexionesStore } from "@/stores/conexionesStore";
import { useRestauracionStore } from "@/stores/restauracion";
import ConsolaProgreso from "@/components/comunes/ConsolaProgreso.vue";
import RenombrarBaseDatos from "./RenombrarBaseDatos.vue";
import SelectorColeccionesRestore from "./SelectorColeccionesRestore.vue";
import SelectorOrigenRestore from "./SelectorOrigenRestore.vue";

const PASOS = [
  { value: 1, title: "Conexión" },
  { value: 2, title: "Origen" },
  { value: 3, title: "Opciones" },
  { value: 4, title: "Confirmar" },
];

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const store = useRestauracionStore();
const {
  conexionId,
  uri,
  origen,
  eliminarAntes,
  espaciosNombresTexto,
  baseDatosOrigen,
  restaurarComo,
  isError,
  errorMensaje,
  ejecutando,
  lineasConsola,
  ultimoResultado,
} = storeToRefs(store);

const snackbar = reactive({ abierto: false, texto: "", color: "success" });

const paso = ref(1);

const extremoBase = computed(() => ({
  icono: "mdi-database",
  nombre: perfiles.value.find((perfil) => perfil.id === conexionId.value)?.nombre || "",
  detalle: restaurarComo.value?.trim() || "",
  vacio: "Elige una conexión",
}));

const extremoArchivo = computed(() => ({
  icono: "mdi-folder-outline",
  nombre: nombreDeRuta(origen.value),
  detalle: origen.value,
  vacio: "Elige un respaldo",
}));

const estado = computed(() =>
  estadoFlujo({
    ejecutando: ejecutando.value,
    ultimoResultado: ultimoResultado.value,
    completo: puedeIniciar.value,
  }),
);

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const resumenConexion = computed(
  () => perfiles.value.find((perfil) => perfil.id === conexionId.value)?.nombre || "",
);

const renombreIncompleto = computed(
  () => !!baseDatosOrigen.value?.trim() !== !!restaurarComo.value?.trim(),
);

const resumenRenombre = computed(() => {
  const origenTrim = baseDatosOrigen.value?.trim();
  const destinoTrim = restaurarComo.value?.trim();
  if (origenTrim && destinoTrim) return `${origenTrim} → ${destinoTrim}`;
  return "Sin renombrar";
});

const puedeIniciar = computed(
  () => !!uri.value && !!origen.value && !ejecutando.value && !renombreIncompleto.value,
);

const esPrimerPaso = computed(() => paso.value === 1);
const esUltimoPaso = computed(() => paso.value === PASOS.length);

const pasoValidoPara = (valor) => {
  if (valor === 1) return !!uri.value;
  if (valor === 2) return !!origen.value;
  if (valor === 3) return !renombreIncompleto.value;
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
};

const handleIniciar = async () => {
  const resultado = await store.iniciarRestauracion();
  snackbar.texto = resultado.success ? "Restauración completada" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
