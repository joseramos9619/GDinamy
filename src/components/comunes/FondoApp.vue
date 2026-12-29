<template>
  <!-- El vidrio solo se percibe si hay color detrás. Es estático a propósito:
       animarlo obligaría a recalcular el desenfoque en cada fotograma. -->
  <svg
    class="fondo"
    viewBox="0 0 1600 1000"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient
        v-for="capa in CAPAS"
        :id="capa.id"
        :key="capa.id"
        x1="0"
        y1="0"
        x2="1"
        y2="1"
      >
        <stop
          offset="0"
          :stop-color="capa.desde"
        />
        <stop
          offset="1"
          :stop-color="capa.hasta"
        />
      </linearGradient>
    </defs>
    <path
      v-for="capa in CAPAS"
      :key="capa.id"
      :d="capa.trazo"
      :fill="`url(#${capa.id})`"
    />
  </svg>
</template>

<script setup>
const CAPAS = [
  { id: "fondo-base", desde: "#1B2FA8", hasta: "#0A5E8C", trazo: "M0 0H1600V1000H0Z" },
  {
    id: "fondo-violeta",
    desde: "#5A2BD0",
    hasta: "#2A2FC4",
    trazo: "M0 0H900C760 240 420 220 300 470C210 660 120 700 0 720Z",
  },
  {
    id: "fondo-turquesa",
    desde: "#0B7F95",
    hasta: "#0A6F6B",
    trazo: "M1600 120C1330 130 1230 330 1010 420C760 520 640 720 700 1000H1600Z",
  },
  {
    id: "fondo-magenta",
    desde: "#B3267F",
    hasta: "#7A2BC2",
    trazo: "M0 640C260 560 420 700 660 690C930 680 1010 840 1180 1000H0Z",
  },
  {
    id: "fondo-coral",
    desde: "#D9503F",
    hasta: "#B02A72",
    trazo: "M0 860C220 780 420 850 560 1000H0Z",
  },
];
</script>

<style scoped>
.fondo {
  position: fixed;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
