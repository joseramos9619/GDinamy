<template>
  <v-container>
    <CabeceraPagina
      titulo="Conexiones"
      descripcion="Los servidores de MongoDB con los que trabajas. Se guardan solo en este equipo."
    >
      <template #acciones>
        <v-btn
          color="primary"
          prepend-icon="mdi-plus"
          @click="handleAbrirCrear"
        >
          Nueva conexión
        </v-btn>
      </template>
    </CabeceraPagina>

    <v-card>
      <ListaConexiones
        :perfiles="perfiles"
        :probando="probando"
        @crear="handleAbrirCrear"
        @editar="handleEditar"
        @eliminar="handleEliminar"
        @probar="handleProbar"
      />
    </v-card>

    <v-dialog
      v-model="mostrarFormulario"
      max-width="520"
    >
      <v-card>
        <v-card-title>{{ perfilEditando ? "Editar conexión" : "Nueva conexión" }}</v-card-title>
        <v-card-text>
          <FormConexion
            :perfil="perfilEditando"
            @guardar="handleGuardar"
            @cancelar="mostrarFormulario = false"
          />
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="confirmarEliminarAbierto"
      max-width="420"
    >
      <v-card>
        <v-card-title>Eliminar conexión</v-card-title>
        <v-card-text>
          ¿Confirmas que quieres eliminar la conexión <strong>{{ perfilAEliminar?.nombre }}</strong>? Esta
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

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import { useConexionesStore } from "@/stores/conexionesStore";
import FormConexion from "./FormConexion.vue";
import ListaConexiones from "./ListaConexiones.vue";

const store = useConexionesStore();
const { perfiles, probando } = storeToRefs(store);

const mostrarFormulario = ref(false);
const perfilEditando = ref(null);
const snackbar = reactive({ abierto: false, texto: "", color: "success" });
const confirmarEliminarAbierto = ref(false);
const perfilAEliminarId = ref(null);

const perfilAEliminar = computed(() =>
  perfiles.value.find((perfil) => perfil.id === perfilAEliminarId.value),
);

const notificar = (texto, color = "success") => {
  snackbar.texto = texto;
  snackbar.color = color;
  snackbar.abierto = true;
};

const handleAbrirCrear = () => {
  perfilEditando.value = null;
  mostrarFormulario.value = true;
};

const handleEditar = (perfil) => {
  perfilEditando.value = perfil;
  mostrarFormulario.value = true;
};

const handleGuardar = async (perfil) => {
  const resultado = await (perfil.id
    ? store.actualizarPerfil(perfil)
    : store.crearPerfil(perfil));

  if (resultado.success) {
    notificar("Conexión guardada");
    mostrarFormulario.value = false;
  } else {
    notificar(resultado.error, "error");
  }
};

const handleEliminar = (id) => {
  perfilAEliminarId.value = id;
  confirmarEliminarAbierto.value = true;
};

const handleConfirmarEliminar = async () => {
  const resultado = await store.quitarPerfil(perfilAEliminarId.value);
  confirmarEliminarAbierto.value = false;
  notificar(resultado.success ? "Conexión eliminada" : resultado.error, resultado.success ? "success" : "error");
};

const handleProbar = async (perfil) => {
  const resultado = await store.probarPerfil(perfil.id, perfil.uri);
  notificar(resultado.success ? "Conexión exitosa" : resultado.error, resultado.success ? "success" : "error");
};

onMounted(() => {
  store.cargarPerfiles();
});
</script>
