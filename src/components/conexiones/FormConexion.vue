<template>
  <v-form
    ref="formRef"
    @submit.prevent="handleGuardar"
  >
    <v-text-field
      v-model="nombre"
      label="Nombre"
      :rules="[reglaRequerido]"
    />
    <v-text-field
      :model-value="enmascarada ? ocultarContrasena(uri) : uri"
      label="URI de conexión"
      placeholder="mongodb://usuario:contraseña@host:puerto"
      class="fuente-datos"
      :readonly="enmascarada"
      :hint="enmascarada ? 'Muestra la contraseña para editar la URI' : ''"
      persistent-hint
      :rules="[reglaRequerido]"
      @update:model-value="handleEditarUri"
    >
      <template
        v-if="conContrasena"
        #append-inner
      >
        <v-btn
          :icon="oculta ? 'mdi-eye-outline' : 'mdi-eye-off-outline'"
          :title="textoBoton"
          :aria-label="textoBoton"
          variant="text"
          density="comfortable"
          size="small"
          @click="oculta = !oculta"
        />
      </template>
    </v-text-field>
    <div class="d-flex ga-2 justify-end">
      <v-btn
        variant="text"
        @click="emit('cancelar')"
      >
        Cancelar
      </v-btn>
      <v-btn
        color="primary"
        type="submit"
      >
        Guardar
      </v-btn>
    </div>
  </v-form>
</template>

<script setup>
import { computed, ref, watch } from "vue";

import { ocultarContrasena, tieneContrasena } from "@/utils/uriSegura";

const props = defineProps({
  perfil: { type: Object, default: null },
});

const emit = defineEmits(["guardar", "cancelar"]);

const formRef = ref(null);
const nombre = ref(props.perfil?.nombre || "");
// Siempre guarda la URI real; el campo solo muestra la versión enmascarada.
const uri = ref(props.perfil?.uri || "");
const oculta = ref(!!props.perfil);

const conContrasena = computed(() => tieneContrasena(uri.value));
const enmascarada = computed(() => oculta.value && conContrasena.value);
const textoBoton = computed(() => (oculta.value ? "Mostrar contraseña" : "Ocultar contraseña"));

const handleEditarUri = (valor) => {
  if (enmascarada.value) return;
  oculta.value = false;
  uri.value = valor;
};

const reglaRequerido = (valor) => !!valor || "Campo requerido";

watch(
  () => props.perfil,
  (nuevo) => {
    nombre.value = nuevo?.nombre || "";
    uri.value = nuevo?.uri || "";
    oculta.value = !!nuevo;
  },
);

const handleGuardar = async () => {
  const { valid } = await formRef.value.validate();
  if (!valid) return;
  emit("guardar", { ...props.perfil, nombre: nombre.value, uri: uri.value });
};
</script>
