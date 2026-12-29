<template>
  <v-app>
    <FondoApp />
    <v-navigation-drawer
      permanent
      width="260"
      class="barra-lateral vidrio"
    >
      <div class="barra-lateral__marca">
        <span
          class="barra-lateral__simbolo"
          aria-hidden="true"
        ><i /><i /><i /></span>
        <div>
          <div class="barra-lateral__nombre">
            GDinamy
          </div>
          <div class="barra-lateral__subtitulo">
            Operación MongoDB
          </div>
        </div>
      </div>

      <nav
        ref="navRef"
        class="barra-lateral__navegacion"
        aria-label="Principal"
      >
        <span
          class="barra-lateral__indicador"
          :style="estiloIndicador"
          aria-hidden="true"
        />
        <v-list
          v-for="grupo in navegacion"
          :key="grupo.titulo"
          nav
          density="compact"
          bg-color="transparent"
          class="barra-lateral__nav"
        >
          <v-list-subheader class="barra-lateral__grupo">
            {{ grupo.titulo }}
          </v-list-subheader>
          <v-list-item
            v-for="item in grupo.items"
            :key="item.to"
            :to="item.to"
            :prepend-icon="item.icono"
            :title="item.titulo"
            rounded="xl"
          />
        </v-list>
      </nav>

      <template #append>
        <v-list
          nav
          density="compact"
          class="barra-lateral__nav"
        >
          <v-list-item
            to="/acerca-de"
            prepend-icon="mdi-information-outline"
            title="Acerca de"
            rounded="xl"
          />
        </v-list>

        <div class="barra-lateral__footer">
          <div>© {{ anioCreacion }} GDinamy, versión {{ version }}</div>
          <a
            href="#"
            class="barra-lateral__autor"
            @click.prevent="handleAbrirPerfilAutor"
          >{{ autor }}</a>
        </div>
      </template>
    </v-navigation-drawer>

    <v-main>
      <router-view v-slot="{ Component }">
        <transition
          name="pagina"
          mode="out-in"
        >
          <component :is="Component" />
        </transition>
      </router-view>
    </v-main>
  </v-app>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { getVersion } from "@tauri-apps/api/app";
import { open } from "@tauri-apps/plugin-shell";

import FondoApp from "@/components/comunes/FondoApp.vue";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { anioCreacion, autor, urlPerfilAutor } from "@/utils/infoApp";

const navegacion = [
  {
    titulo: "Mover datos",
    items: [
      { to: "/respaldos", titulo: "Respaldos", icono: "mdi-database-export" },
      { to: "/restauracion", titulo: "Restauración", icono: "mdi-database-import" },
      { to: "/importacion", titulo: "Importación", icono: "mdi-file-import-outline" },
      { to: "/exportacion", titulo: "Exportación", icono: "mdi-file-export-outline" },
    ],
  },
  {
    titulo: "Trabajar con datos",
    items: [
      { to: "/explorador", titulo: "Explorador", icono: "mdi-database-search-outline" },
      { to: "/indices", titulo: "Índices", icono: "mdi-key-outline" },
      { to: "/esquema", titulo: "Esquema", icono: "mdi-table-eye" },
      { to: "/agregacion", titulo: "Agregación", icono: "mdi-source-branch" },
      { to: "/comparacion", titulo: "Comparación", icono: "mdi-compare-horizontal" },
    ],
  },
  {
    titulo: "Este equipo",
    items: [
      { to: "/conexiones", titulo: "Conexiones", icono: "mdi-server-network" },
      { to: "/historial", titulo: "Historial", icono: "mdi-history" },
    ],
  },
];

const route = useRoute();
const navRef = ref(null);
const estiloIndicador = ref({ opacity: 0 });

// Una sola marca que se desliza hasta la sección activa.
const moverIndicador = async () => {
  await nextTick();
  const activo = navRef.value?.querySelector(".v-list-item--active");
  if (!activo) {
    estiloIndicador.value = { ...estiloIndicador.value, opacity: 0 };
    return;
  }
  const { top, height } = activo.getBoundingClientRect();
  const desplazamiento = top - navRef.value.getBoundingClientRect().top;
  estiloIndicador.value = {
    height: `${height}px`,
    opacity: 1,
    transform: `translateY(${desplazamiento}px)`,
  };
};

watch(() => route.path, moverIndicador, { flush: "post" });

const version = ref("");

const handleAbrirPerfilAutor = () => open(urlPerfilAutor);

// El menú cambia de altura con la ventana: la marca se recoloca al terminar.
const observador = new ResizeObserver(() => moverIndicador());

onBeforeUnmount(() => observador.disconnect());

onMounted(async () => {
  moverIndicador();
  observador.observe(navRef.value);
  version.value = await getVersion();
  useContextoConexionStore().restaurarContexto();
});
</script>

<style scoped>
/* Panel flotante, separado de los bordes de la ventana. */
.barra-lateral.v-navigation-drawer {
  top: 12px !important;
  left: 12px !important;
  width: 248px !important;
  height: calc(100% - 24px) !important;
  border: 0;
  border-radius: 24px;
  background-color: var(--vidrio-tinte);
}

.barra-lateral__marca {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 22px 20px 18px;
}

.barra-lateral__simbolo {
  display: flex;
  gap: 3px;
}

.barra-lateral__simbolo i {
  width: 7px;
  height: 18px;
  background: rgb(var(--v-theme-primary));
  border-radius: 4px;
}

.barra-lateral__simbolo i:nth-child(1) {
  opacity: 0.35;
}

.barra-lateral__simbolo i:nth-child(2) {
  opacity: 0.65;
}

.barra-lateral__nombre {
  font-size: 1.1rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.barra-lateral__subtitulo {
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), 0.82);
}

.barra-lateral__navegacion {
  position: relative;
}

.barra-lateral__indicador {
  position: absolute;
  inset: 0 12px auto;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.2);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 6px 16px -8px rgba(5, 4, 36, 0.7);
  transition:
    transform 420ms cubic-bezier(0.3, 1.35, 0.5, 1),
    opacity 160ms ease;
}

.barra-lateral__nav {
  padding: 4px 12px;
}

.barra-lateral__grupo {
  font-size: 0.8rem;
}

.barra-lateral__nav :deep(.v-list-item) {
  min-height: 40px;
  margin-block: 2px;
}

.barra-lateral__nav :deep(.v-list-item__spacer) {
  width: 14px;
}

/* La marca deslizante ya señala la sección activa. */
.barra-lateral__navegacion :deep(.v-list-item--active > .v-list-item__overlay) {
  opacity: 0;
}

.barra-lateral__footer {
  padding: 12px 20px 18px;
  font-size: 0.7rem;
  line-height: 1.5;
  color: rgba(var(--v-theme-on-surface), 0.82);
}

/* Con poca altura se compacta el menú para que quepan todas las secciones. */
@media (max-height: 760px) {
  .barra-lateral__marca {
    padding: 12px 20px 6px;
  }

  .barra-lateral__nav {
    padding-block: 0;
  }

  .barra-lateral__nav :deep(.v-list-item) {
    min-height: 30px;
    margin-block: 0;
    padding-block: 0;
  }

  .barra-lateral__nav :deep(.v-list-subheader) {
    min-height: 26px;
  }

  .barra-lateral__footer {
    padding-block: 4px 8px;
  }
}

.barra-lateral__autor {
  color: inherit;
  text-decoration: none;
}

.barra-lateral__autor:hover {
  text-decoration: underline;
}
</style>
