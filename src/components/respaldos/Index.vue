<template>
  <v-container>
    <CabeceraPagina
      titulo="Respaldos"
      descripcion="Copia una base de datos, o solo algunas colecciones, a una carpeta de tu equipo."
    />

    <FlujoDatos
      :origen="extremoBase"
      :destino="extremoArchivo"
      :estado="estado"
    />
    <WizardRespaldo @finalizado="handleFinalizado" />

    <v-snackbar
      v-model="snackbar.abierto"
      :color="snackbar.color"
    >
      {{ snackbar.texto }}
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { computed, reactive } from "vue";
import { storeToRefs } from "pinia";

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import FlujoDatos from "@/components/comunes/FlujoDatos.vue";
import { useConexionesStore } from "@/stores/conexionesStore";
import { useRespaldosStore } from "@/stores/respaldos";
import { estadoFlujo, nombreDeRuta } from "@/utils/flujo";
import WizardRespaldo from "./WizardRespaldo.vue";

const { perfiles } = storeToRefs(useConexionesStore());
const { conexionId, uri, baseDatos, destino, ejecutando, ultimoResultado } =
  storeToRefs(useRespaldosStore());

const snackbar = reactive({ abierto: false, texto: "", color: "success" });

const extremoBase = computed(() => ({
  icono: "mdi-database",
  nombre: perfiles.value.find((perfil) => perfil.id === conexionId.value)?.nombre || "",
  detalle: conexionId.value ? baseDatos.value || "Todas las bases de datos" : "",
  vacio: "Elige una conexión",
}));

const extremoArchivo = computed(() => ({
  icono: "mdi-folder-outline",
  nombre: nombreDeRuta(destino.value),
  detalle: destino.value,
  vacio: "Elige una carpeta",
}));

const estado = computed(() =>
  estadoFlujo({
    ejecutando: ejecutando.value,
    ultimoResultado: ultimoResultado.value,
    completo: !!uri.value && !!destino.value,
  }),
);

const handleFinalizado = (resultado) => {
  snackbar.texto = resultado.success ? "Respaldo completado" : resultado.error;
  snackbar.color = resultado.success ? "success" : "error";
  snackbar.abierto = true;
};
</script>
