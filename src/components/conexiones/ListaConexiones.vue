<template>
  <v-list>
    <v-list-item
      v-for="perfil in perfiles"
      :key="perfil.id"
      :title="perfil.nombre"
    >
      <template #subtitle>
        <span class="fuente-datos text-caption">{{ ocultarContrasena(perfil.uri) }}</span>
      </template>

      <template #append>
        <v-btn
          icon="mdi-connection"
          title="Probar conexión"
          :aria-label="`Probar conexión: ${perfil.nombre}`"
          variant="text"
          :loading="probando[perfil.id]"
          @click="emit('probar', perfil)"
        />
        <v-btn
          icon="mdi-pencil"
          title="Editar conexión"
          :aria-label="`Editar conexión: ${perfil.nombre}`"
          variant="text"
          @click="emit('editar', perfil)"
        />
        <v-btn
          icon="mdi-delete"
          title="Eliminar conexión"
          :aria-label="`Eliminar conexión: ${perfil.nombre}`"
          variant="text"
          @click="emit('eliminar', perfil.id)"
        />
      </template>
    </v-list-item>
    <v-list-item v-if="!perfiles.length">
      <v-list-item-title class="text-medium-emphasis">
        No hay conexiones guardadas todavía.
      </v-list-item-title>

      <template #append>
        <v-btn
          color="primary"
          prepend-icon="mdi-plus"
          @click="emit('crear')"
        >
          Nueva conexión
        </v-btn>
      </template>
    </v-list-item>
  </v-list>
</template>

<script setup>
import { ocultarContrasena } from "@/utils/uriSegura";

defineProps({
  perfiles: { type: Array, default: () => [] },
  probando: { type: Object, default: () => ({}) },
});

const emit = defineEmits(["crear", "editar", "eliminar", "probar"]);
</script>
