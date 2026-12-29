<template>
  <v-sheet
    class="consola"
    rounded="lg"
  >
    <div class="consola__cabecera">
      <span
        class="consola__estado"
        :class="{ 'consola__estado--activo': ejecutando }"
      />
      {{ ejecutando ? "Proceso en ejecución" : "Salida del proceso" }}
    </div>

    <div
      ref="cuerpoRef"
      class="consola__cuerpo"
    >
      <div
        v-for="(linea, indice) in lineas"
        :key="indice"
        class="consola__linea"
        :class="{ 'consola__linea--error': /error/i.test(linea) }"
      >
        {{ linea }}
      </div>
      <div
        v-if="ejecutando"
        class="consola__linea consola__linea--activa"
      >
        <v-progress-circular
          indeterminate
          size="14"
          width="2"
          class="mr-2"
        />
        Ejecutando...
      </div>
    </div>
  </v-sheet>
</template>

<script setup>
import { nextTick, ref, watch } from "vue";

const props = defineProps({
  lineas: { type: Array, default: () => [] },
  ejecutando: { type: Boolean, default: false },
});

const cuerpoRef = ref(null);

watch(
  () => props.lineas.length,
  async () => {
    await nextTick();
    if (cuerpoRef.value) cuerpoRef.value.scrollTop = cuerpoRef.value.scrollHeight;
  },
);
</script>

<style scoped>
.consola {
  overflow: hidden;
  background: rgba(6, 5, 32, 0.62);
  color: #dce3ff;
}

.consola__cabecera {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.22);
  font-size: 0.75rem;
  color: rgba(220, 227, 255, 0.74);
}

.consola__estado {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
  background: rgba(220, 227, 255, 0.4);
}

.consola__estado--activo {
  background: rgb(var(--v-theme-secondary));
  box-shadow: 0 0 0 3px rgba(var(--v-theme-secondary), 0.25);
}

.consola__cuerpo {
  height: 240px;
  overflow-y: auto;
  padding: 12px 14px;
  font-family: "JetBrains Mono", "Consolas", monospace;
  font-size: 0.75rem;
  line-height: 1.6;
}

.consola__linea {
  white-space: pre-wrap;
  word-break: break-all;
}

.consola__linea--error {
  color: rgb(var(--v-theme-error));
}

.consola__linea--activa {
  display: flex;
  align-items: center;
  color: rgb(var(--v-theme-secondary));
}
</style>
