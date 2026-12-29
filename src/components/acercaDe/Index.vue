<template>
  <v-container>
    <CabeceraPagina
      titulo="Acerca de"
      descripcion="Versión, autoría y software incluido en GDinamy."
    />

    <v-card>
      <v-card-text>
        <div class="d-flex align-center ga-3">
          <span class="acerca-de__punto" />
          <div>
            <div class="text-h6">
              GDinamy
            </div>
            <div class="text-medium-emphasis">
              Gestión y operación de bases de datos MongoDB
            </div>
          </div>
        </div>

        <v-divider class="my-4" />

        <v-list density="comfortable">
          <v-list-item title="Versión">
            <template #append>
              v{{ version }}
            </template>
          </v-list-item>
          <v-list-item title="Año de creación">
            <template #append>
              {{ anioCreacion }}
            </template>
          </v-list-item>
          <v-list-item title="Autor">
            <template #append>
              <a
                href="#"
                class="acerca-de__link"
                @click.prevent="handleAbrirPerfilAutor"
              >{{ autor }}</a>
            </template>
          </v-list-item>
        </v-list>

        <v-divider class="my-4" />

        <h2 class="text-subtitle-1 mb-2">
          Construido con
        </h2>
        <p class="text-medium-emphasis mb-4">
          Tauri v2, Vue 3, Vuetify y Pinia.
        </p>

        <h2 class="text-subtitle-1 mb-2">
          Créditos
        </h2>
        <p class="text-medium-emphasis">
          GDinamy embebe los binarios oficiales de
          <a
            href="#"
            class="acerca-de__link"
            @click.prevent="handleAbrirDatabaseTools"
          >MongoDB Database Tools</a>
          (<span class="fuente-datos">mongodump</span>,
          <span class="fuente-datos">mongorestore</span>,
          <span class="fuente-datos">mongoexport</span>,
          <span class="fuente-datos">mongoimport</span>), propiedad de MongoDB, Inc.
          GDinamy no modifica ni redistribuye su código fuente, solo ejecuta los binarios
          oficiales publicados por MongoDB.
        </p>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { getVersion } from "@tauri-apps/api/app";
import { open } from "@tauri-apps/plugin-shell";

import CabeceraPagina from "@/components/comunes/CabeceraPagina.vue";
import { anioCreacion, autor, urlPerfilAutor } from "@/utils/infoApp";

const version = ref("");

const handleAbrirPerfilAutor = () => open(urlPerfilAutor);
const handleAbrirDatabaseTools = () => open("https://www.mongodb.com/try/download/database-tools");

onMounted(async () => {
  version.value = await getVersion();
});
</script>

<style scoped>
.acerca-de__punto {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
}

.acerca-de__link {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

.acerca-de__link:hover {
  text-decoration: underline;
}
</style>
