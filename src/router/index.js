import { createRouter, createWebHistory } from "vue-router";

const routes = [
  { path: "/", redirect: "/respaldos" },
  {
    path: "/conexiones",
    name: "conexiones",
    component: () => import("@/components/conexiones/Index.vue"),
  },
  {
    path: "/respaldos",
    name: "respaldos",
    component: () => import("@/components/respaldos/Index.vue"),
  },
  {
    path: "/restauracion",
    name: "restauracion",
    component: () => import("@/components/restauracion/Index.vue"),
  },
  {
    path: "/historial",
    name: "historial",
    component: () => import("@/components/historial/Index.vue"),
  },
  {
    path: "/importacion",
    name: "importacion",
    component: () => import("@/components/importacion/Index.vue"),
  },
  {
    path: "/exportacion",
    name: "exportacion",
    component: () => import("@/components/exportacion/Index.vue"),
  },
  {
    path: "/explorador",
    name: "explorador",
    component: () => import("@/components/explorador/Index.vue"),
  },
  {
    path: "/indices",
    name: "indices",
    component: () => import("@/components/indices/Index.vue"),
  },
  {
    path: "/esquema",
    name: "esquema",
    component: () => import("@/components/esquema/Index.vue"),
  },
  {
    path: "/agregacion",
    name: "agregacion",
    component: () => import("@/components/agregacion/Index.vue"),
  },
  {
    path: "/comparacion",
    name: "comparacion",
    component: () => import("@/components/comparacion/Index.vue"),
  },
  {
    path: "/acerca-de",
    name: "acercaDe",
    component: () => import("@/components/acercaDe/Index.vue"),
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
