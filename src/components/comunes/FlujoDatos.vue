<template>
  <section
    class="flujo"
    :class="`flujo--${estado}`"
    aria-label="Recorrido de los datos"
  >
    <div class="flujo__extremo">
      <span class="flujo__icono"><v-icon :icon="origen.icono" /></span>
      <div class="flujo__textos">
        <div class="flujo__nombre">
          {{ origen.nombre || origen.vacio }}
        </div>
        <div
          v-if="origen.detalle"
          class="flujo__detalle"
        >
          {{ origen.detalle }}
        </div>
      </div>
    </div>

    <div class="flujo__centro">
      <div
        class="flujo__via"
        aria-hidden="true"
      >
        <span
          v-for="n in DOCUMENTOS"
          :key="n"
          class="flujo__documento"
          :style="{ '--n': n - 1 }"
        />
      </div>
      <div
        class="flujo__estado"
        role="status"
      >
        {{ TEXTOS[estado] }}
      </div>
    </div>

    <div class="flujo__extremo flujo__extremo--destino">
      <span class="flujo__icono"><v-icon :icon="destino.icono" /></span>
      <div class="flujo__textos">
        <div class="flujo__nombre">
          {{ destino.nombre || destino.vacio }}
        </div>
        <div
          v-if="destino.detalle"
          class="flujo__detalle"
        >
          {{ destino.detalle }}
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
// Cada extremo es { icono, nombre, detalle, vacio }; `vacio` se muestra
// mientras no haya nombre.
defineProps({
  origen: { type: Object, required: true },
  destino: { type: Object, required: true },
  estado: {
    type: String,
    default: "pendiente",
    validator: (valor) => ["pendiente", "listo", "activo", "exito", "error"].includes(valor),
  },
});

const DOCUMENTOS = 7;

const TEXTOS = {
  pendiente: "Faltan datos",
  listo: "Listo para empezar",
  activo: "Moviendo documentos",
  exito: "Completado",
  error: "Se detuvo por un error",
};
</script>

<style scoped>
.flujo {
  --flujo-color: #5a6796;
  --flujo-corte: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(140px, 0.8fr) minmax(0, 1fr);
  align-items: center;
  gap: 28px;
  margin-bottom: 32px;
  padding: 12px 0;
}

.flujo--listo,
.flujo--activo {
  --flujo-color: rgb(var(--v-theme-secondary));
}

.flujo--exito {
  --flujo-color: rgb(var(--v-theme-success));
}

.flujo--error {
  --flujo-color: rgb(var(--v-theme-error));
}

.flujo__extremo {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.flujo__extremo--destino {
  flex-direction: row-reverse;
  text-align: right;
}

.flujo__icono {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 80px;
  height: 80px;
  font-size: 1.5rem;
  clip-path: polygon(
    var(--flujo-corte) 0,
    100% 0,
    100% calc(100% - var(--flujo-corte)),
    calc(100% - var(--flujo-corte)) 100%,
    0 100%,
    0 var(--flujo-corte)
  );
  background: rgb(var(--v-theme-superficie-alta));
  color: rgb(var(--v-theme-secondary));
  transition:
    background-color 300ms ease,
    color 300ms ease;
}

.flujo--exito .flujo__extremo--destino .flujo__icono {
  background: rgb(var(--v-theme-success));
  color: rgb(var(--v-theme-on-success));
}

.flujo__textos {
  min-width: 0;
}

.flujo__nombre,
.flujo__detalle {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flujo__nombre {
  font-family: "Chakra Petch", "IBM Plex Sans", sans-serif;
  font-size: 1.15rem;
  font-weight: 600;
}

.flujo__detalle {
  font-size: 0.85rem;
  line-height: 1.4;
  color: rgba(var(--v-theme-on-background), 0.72);
}

/* Compensa el texto de estado para que la vía quede a la altura de los iconos. */
.flujo__centro {
  padding-top: 28px;
}

.flujo__via {
  position: relative;
  height: 32px;
  overflow: hidden;
}

.flujo__via::before {
  position: absolute;
  inset: 15px 0 auto;
  height: 2px;
  background: rgb(var(--v-theme-superficie-alta));
  content: "";
}

/* Cada documento ocupa todo el ancho de la vía y solo pinta su inicio: así se
   desplaza con transform, sin recalcular el diseño en cada fotograma.
   Su posición cuenta la operación: esperan en el origen, viajan y quedan
   apilados en el destino; si algo falla, se detienen a mitad de camino. */
.flujo__documento {
  position: absolute;
  inset: 0;
  transform: translateX(calc(var(--n) * 11px));
  transition: transform 700ms cubic-bezier(0.3, 0.9, 0.3, 1);
  transition-delay: calc((6 - var(--n)) * 45ms);
}

.flujo__documento::before {
  position: absolute;
  top: 5px;
  left: 0;
  width: 17px;
  height: 22px;
  clip-path: polygon(0 0, 65% 0, 100% 28%, 100% 100%, 0 100%);
  background: var(--flujo-color);
  box-shadow: inset 1px 0 0 rgb(var(--v-theme-background));
  content: "";
  transition: background-color 300ms ease;
}

.flujo--exito .flujo__documento {
  transform: translateX(calc(100% - 83px + var(--n) * 11px));
}

.flujo--error .flujo__documento {
  transform: translateX(calc((var(--n) + 0.5) * 100% / 9));
}

.flujo--activo .flujo__documento {
  animation: recorrer 2.8s linear infinite;
  animation-delay: calc(var(--n) * -0.4s);
}

.flujo__estado {
  margin-top: 8px;
  font-size: 0.85rem;
  text-align: center;
  color: rgba(var(--v-theme-on-background), 0.72);
}

/* En ventanas estrechas el texto baja debajo de cada icono para no cortarse. */
@media (max-width: 1100px) {
  .flujo {
    align-items: start;
  }

  .flujo__extremo,
  .flujo__extremo--destino {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .flujo__extremo--destino {
    align-items: flex-end;
  }

  .flujo__textos {
    max-width: 100%;
  }

  .flujo__icono {
    width: 64px;
    height: 64px;
  }

  .flujo__centro {
    padding-top: 16px;
  }
}

@keyframes recorrer {
  from {
    transform: translateX(-20px);
  }

  to {
    transform: translateX(100%);
  }
}
</style>
