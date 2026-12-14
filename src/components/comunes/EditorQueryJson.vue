<template>
  <v-textarea
    ref="campoRef"
    :model-value="modelValue"
    :label="label"
    placeholder="{ &quot;estado&quot;: &quot;activo&quot; }"
    rows="3"
    :error-messages="errorMensaje"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #append-inner>
      <AyudaOperadoresJson
        variante="filtro"
        @insertar="insertarSnippet"
      />
    </template>
  </v-textarea>
</template>

<script setup>
import { computed, nextTick, ref } from "vue";

import { esJsonValido } from "@/utils/validadorJson";
import AyudaOperadoresJson from "@/components/comunes/AyudaOperadoresJson.vue";

const props = defineProps({
  modelValue: { type: String, default: "" },
  label: { type: String, default: "Filtro (JSON, opcional)" },
});

const emit = defineEmits(["update:modelValue"]);

const errorMensaje = computed(() => (esJsonValido(props.modelValue) ? "" : "JSON inválido"));

const campoRef = ref(null);

const insertarSnippet = (snippet) => {
  const el = campoRef.value;
  const texto = props.modelValue;
  const inicio = el?.selectionStart ?? texto.length;
  const fin = el?.selectionEnd ?? texto.length;
  const nuevoTexto = texto.slice(0, inicio) + snippet + texto.slice(fin);
  emit("update:modelValue", nuevoTexto);
  nextTick(() => {
    el?.focus();
    el?.setSelectionRange(inicio + snippet.length, inicio + snippet.length);
  });
};
</script>
