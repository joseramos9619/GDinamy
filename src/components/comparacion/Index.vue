<template>
  <v-container>
    <h1 class="pagina-titulo mb-4">
      Comparación y sincronización
    </h1>

    <v-card>
      <v-card-text>
        <v-row>
          <v-col
            cols="12"
            md="6"
          >
            <h2 class="text-subtitle-1 mb-2">
              Origen
            </h2>

            <v-select
              v-model="conexionIdOrigen"
              :items="itemsConexiones"
              label="Conexión"
              @update:model-value="handleSeleccionarConexionOrigen"
            />

            <template v-if="uriOrigen">
              <v-select
                :model-value="baseDatosOrigen"
                :items="itemsBasesDatosOrigen"
                :loading="isLoading"
                label="Base de datos"
                @update:model-value="handleSeleccionarBaseDatosOrigen"
              />

              <v-select
                :model-value="coleccionOrigen"
                :items="coleccionesOrigen"
                :loading="isLoading"
                :disabled="!baseDatosOrigen"
                label="Colección"
                @update:model-value="handleSeleccionarColeccionOrigen"
              />
            </template>
          </v-col>

          <v-col
            cols="12"
            md="6"
          >
            <h2 class="text-subtitle-1 mb-2">
              Destino
            </h2>

            <v-select
              v-model="conexionIdDestino"
              :items="itemsConexiones"
              label="Conexión"
              @update:model-value="handleSeleccionarConexionDestino"
            />

            <template v-if="uriDestino">
              <v-select
                :model-value="baseDatosDestino"
                :items="itemsBasesDatosDestino"
                :loading="isLoading"
                label="Base de datos"
                @update:model-value="handleSeleccionarBaseDatosDestino"
              />

              <v-select
                :model-value="coleccionDestino"
                :items="coleccionesDestino"
                :loading="isLoading"
                :disabled="!baseDatosDestino"
                label="Colección"
                @update:model-value="handleSeleccionarColeccionDestino"
              />
            </template>
          </v-col>
        </v-row>

        <v-text-field
          v-model.number="limite"
          type="number"
          min="1"
          label="Límite de documentos a comparar (opcional)"
          hint="Dejalo vacío para comparar sin límite"
          persistent-hint
          clearable
          class="mt-2"
          @keyup.enter="puedeComparar && handleComparar()"
        />

        <v-alert
          v-if="origenIgualADestino"
          type="error"
          variant="tonal"
          class="mt-4"
        >
          El origen y el destino apuntan exactamente a la misma colección (misma conexión, base de
          datos y colección). Elegí un destino distinto para poder comparar.
        </v-alert>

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
            :disabled="!puedeComparar"
            :loading="isLoading"
            @click="handleComparar"
          >
            Comparar
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <template v-if="seComparo">
      <v-alert
        v-if="truncado"
        type="warning"
        variant="tonal"
        class="mt-4"
      >
        La comparación se truncó por el límite configurado: puede haber más diferencias de las
        que se muestran acá. No se puede aplicar una sincronización sobre un diff parcial.
      </v-alert>

      <v-card class="mt-4">
        <v-card-text>
          <h2 class="text-subtitle-1 mb-2">
            Solo en origen ({{ soloEnOrigen.length }})
          </h2>

          <v-table
            v-if="soloEnOrigen.length"
            density="comfortable"
          >
            <thead>
              <tr>
                <th />
                <th>_id</th>
                <th>Documento</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(doc, indice) in soloEnOrigen"
                :key="`origen-${indice}`"
              >
                <td>
                  <v-checkbox-btn
                    :model-value="seleccionSoloEnOrigen[indice]"
                    @update:model-value="store.alternarSeleccionSoloEnOrigen(indice)"
                  />
                </td>
                <td>{{ formatearId(doc._id) }}</td>
                <td class="fuente-datos">
                  {{ formatearCelda(doc) }}
                </td>
              </tr>
            </tbody>
          </v-table>
          <p
            v-else
            class="text-medium-emphasis"
          >
            No hay documentos que estén solo en el origen.
          </p>

          <v-divider class="my-6" />

          <h2 class="text-subtitle-1 mb-2">
            Diferentes ({{ diferentes.length }})
          </h2>

          <v-table
            v-if="diferentes.length"
            density="comfortable"
          >
            <thead>
              <tr>
                <th />
                <th>_id</th>
                <th>Origen</th>
                <th>Destino</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(entrada, indice) in diferentes"
                :key="`diferente-${indice}`"
              >
                <td>
                  <v-checkbox-btn
                    :model-value="seleccionDiferentes[indice]"
                    @update:model-value="store.alternarSeleccionDiferente(indice)"
                  />
                </td>
                <td>{{ formatearId(entrada.id) }}</td>
                <td class="fuente-datos">
                  {{ formatearCelda(entrada.origen) }}
                </td>
                <td class="fuente-datos">
                  {{ formatearCelda(entrada.destino) }}
                </td>
              </tr>
            </tbody>
          </v-table>
          <p
            v-else
            class="text-medium-emphasis"
          >
            No hay documentos con diferencias.
          </p>

          <v-divider class="my-6" />

          <h2 class="text-subtitle-1 mb-2">
            Solo en destino ({{ soloEnDestino.length }})
          </h2>

          <v-table
            v-if="soloEnDestino.length"
            density="comfortable"
          >
            <thead>
              <tr>
                <th />
                <th>_id</th>
                <th>Documento</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(doc, indice) in soloEnDestino"
                :key="`destino-${indice}`"
              >
                <td>
                  <v-checkbox-btn
                    :model-value="seleccionSoloEnDestino[indice]"
                    @update:model-value="store.alternarSeleccionSoloEnDestino(indice)"
                  />
                </td>
                <td>{{ formatearId(doc._id) }}</td>
                <td class="fuente-datos">
                  {{ formatearCelda(doc) }}
                </td>
              </tr>
            </tbody>
          </v-table>
          <p
            v-else
            class="text-medium-emphasis"
          >
            No hay documentos que estén solo en el destino.
          </p>

          <p class="text-medium-emphasis mt-4">
            {{ identicos }} documento(s) idéntico(s) en ambos lados (no requieren ninguna acción).
          </p>

          <div class="d-flex justify-end mt-4">
            <v-btn
              color="primary"
              :disabled="!puedeAplicar"
              :loading="isLoading"
              @click="confirmarAplicarAbierto = true"
            >
              Aplicar seleccionados
            </v-btn>
          </div>
        </v-card-text>
      </v-card>
    </template>

    <v-card
      v-if="resultadosAplicacion.length"
      class="mt-4"
    >
      <v-card-text>
        <h2 class="text-subtitle-1 mb-2">
          Resultado de la sincronización
        </h2>

        <v-alert
          v-if="hayFallos"
          type="warning"
          variant="tonal"
          class="mb-4"
        >
          Algunas operaciones fallaron. Revisá el detalle por documento abajo.
        </v-alert>
        <v-alert
          v-else
          type="success"
          variant="tonal"
          class="mb-4"
        >
          Todas las operaciones se aplicaron correctamente.
        </v-alert>

        <v-table density="comfortable">
          <thead>
            <tr>
              <th>_id</th>
              <th>Estado</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(item, indice) in resultadosAplicacion"
              :key="`resultado-${indice}`"
            >
              <td>{{ formatearId(item.id) }}</td>
              <td>{{ item.exito ? "Éxito" : "Error" }}</td>
              <td>{{ item.error || "" }}</td>
            </tr>
          </tbody>
        </v-table>

        <v-alert
          type="info"
          variant="tonal"
          class="mt-4"
        >
          El diff mostrado antes de aplicar ya no es confiable (el destino cambió). Volvé a
          comparar para ver el estado actualizado.
        </v-alert>
      </v-card-text>
    </v-card>

    <v-dialog
      v-model="confirmarAplicarAbierto"
      max-width="480"
    >
      <v-card>
        <v-card-title>Aplicar sincronización</v-card-title>
        <v-card-text>
          Se van a <strong>insertar {{ resumenOperaciones.insertar }}</strong>,
          <strong>reemplazar {{ resumenOperaciones.reemplazar }}</strong> y
          <strong>eliminar {{ resumenOperaciones.eliminar }}</strong> documentos en
          <strong>{{ baseDatosDestino }}.{{ coleccionDestino }}</strong>. Esta acción escribe
          directamente en destino y no se puede deshacer.
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn
            variant="text"
            @click="confirmarAplicarAbierto = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :loading="isLoading"
            @click="handleConfirmarAplicar"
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

import { useComparacionStore } from "@/stores/comparacion";
import { useConexionesStore } from "@/stores/conexionesStore";

const conexionesStore = useConexionesStore();
const { perfiles } = storeToRefs(conexionesStore);

const store = useComparacionStore();
const {
  conexionIdOrigen,
  uriOrigen,
  basesDatosOrigen,
  baseDatosOrigen,
  coleccionesOrigen,
  coleccionOrigen,
  conexionIdDestino,
  uriDestino,
  basesDatosDestino,
  baseDatosDestino,
  coleccionesDestino,
  coleccionDestino,
  limite,
  soloEnOrigen,
  soloEnDestino,
  diferentes,
  identicos,
  truncado,
  seleccionSoloEnOrigen,
  seleccionDiferentes,
  seleccionSoloEnDestino,
  resultadosAplicacion,
  origenIgualADestino,
  puedeAplicar,
  isLoading,
  isError,
  errorMensaje,
} = storeToRefs(store);

const snackbar = reactive({ abierto: false, texto: "", color: "success" });
const confirmarAplicarAbierto = ref(false);
const seComparo = ref(false);

const itemsConexiones = computed(() =>
  perfiles.value.map((perfil) => ({ title: perfil.nombre, value: perfil.id })),
);

const itemsBasesDatosOrigen = computed(() =>
  basesDatosOrigen.value.map((base) => ({ title: base.nombre, value: base.nombre })),
);

const itemsBasesDatosDestino = computed(() =>
  basesDatosDestino.value.map((base) => ({ title: base.nombre, value: base.nombre })),
);

const puedeComparar = computed(
  () => !!coleccionOrigen.value && !!coleccionDestino.value && !origenIgualADestino.value,
);

const hayFallos = computed(() => resultadosAplicacion.value.some((item) => !item.exito));

const resumenOperaciones = computed(() => {
  const operaciones = store.operaciones;
  return {
    insertar: operaciones.filter((op) => op.accion === "insertar").length,
    reemplazar: operaciones.filter((op) => op.accion === "reemplazar").length,
    eliminar: operaciones.filter((op) => op.accion === "eliminar").length,
  };
});

const formatearId = (id) => {
  if (id && typeof id === "object" && "$oid" in id) return id.$oid;
  if (id && typeof id === "object") return JSON.stringify(id);
  return String(id);
};

const formatearCelda = (valor) => (valor && typeof valor === "object" ? JSON.stringify(valor) : valor);

const handleSeleccionarConexionOrigen = (id) => {
  const perfil = perfiles.value.find((p) => p.id === id);
  if (perfil) store.seleccionarConexionOrigen(perfil);
  store.cargarBasesDatosOrigen();
  seComparo.value = false;
};

const handleSeleccionarBaseDatosOrigen = (nombreBase) => {
  store.seleccionarBaseDatosOrigen(nombreBase);
  seComparo.value = false;
};

const handleSeleccionarColeccionOrigen = (nombreColeccion) => {
  store.seleccionarColeccionOrigen(nombreColeccion);
  seComparo.value = false;
};

const handleSeleccionarConexionDestino = (id) => {
  const perfil = perfiles.value.find((p) => p.id === id);
  if (perfil) store.seleccionarConexionDestino(perfil);
  store.cargarBasesDatosDestino();
  seComparo.value = false;
};

const handleSeleccionarBaseDatosDestino = (nombreBase) => {
  store.seleccionarBaseDatosDestino(nombreBase);
  seComparo.value = false;
};

const handleSeleccionarColeccionDestino = (nombreColeccion) => {
  store.seleccionarColeccionDestino(nombreColeccion);
  seComparo.value = false;
};

const handleComparar = async () => {
  const resultado = await store.comparar();
  seComparo.value = resultado.success;
};

const handleConfirmarAplicar = async () => {
  const resultado = await store.aplicarSincronizacion();
  confirmarAplicarAbierto.value = false;

  if (!resultado.success) {
    snackbar.texto = resultado.error;
    snackbar.color = "error";
    snackbar.abierto = true;
    return;
  }

  // El store ya limpió el diff y las selecciones: ocultamos la comparación
  // vigente para no ofrecer un "Aplicar" sobre datos que quedaron viejos.
  seComparo.value = false;

  if (!resultado.data.some((item) => !item.exito)) {
    snackbar.texto = "Sincronización aplicada correctamente";
    snackbar.color = "success";
    snackbar.abierto = true;
  }
};

onMounted(() => {
  conexionesStore.cargarPerfiles();
});
</script>
