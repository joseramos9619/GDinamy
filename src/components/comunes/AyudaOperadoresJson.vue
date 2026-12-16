<template>
  <v-menu>
    <template #activator="{ props: propsActivador }">
      <v-btn
        icon="mdi-help-circle-outline"
        variant="text"
        density="comfortable"
        size="small"
        v-bind="propsActivador"
      />
    </template>

    <v-list density="compact">
      <v-list-item
        v-for="snippet in snippets"
        :key="snippet.etiqueta"
        :title="snippet.etiqueta"
        @click="emit('insertar', snippet.texto)"
      >
        <template #subtitle>
          <span class="fuente-datos texto-snippet">{{ snippet.texto }}</span>
        </template>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script setup>
import { computed } from "vue";

const SNIPPETS_FILTRO = [
  { etiqueta: "Igual a", texto: '{ "campo": "valor" }' },
  { etiqueta: "Mayor que", texto: '{ "campo": { "$gt": 0 } }' },
  { etiqueta: "Menor que", texto: '{ "campo": { "$lt": 0 } }' },
  { etiqueta: "En una lista", texto: '{ "campo": { "$in": ["valor1", "valor2"] } }' },
  { etiqueta: "Existe", texto: '{ "campo": { "$exists": true } }' },
  {
    etiqueta: "Coincide con patrón",
    texto: '{ "campo": { "$regex": "patron", "$options": "i" } }',
  },
  {
    etiqueta: "Todas las condiciones (Y)",
    texto: '{ "$and": [ { "campoA": "valor" }, { "campoB": "valor" } ] }',
  },
  {
    etiqueta: "Alguna condición (O)",
    texto: '{ "$or": [ { "campoA": "valor" }, { "campoB": "valor" } ] }',
  },
];

const SNIPPETS_PIPELINE = [
  { etiqueta: "Filtrar ($match)", texto: '{ "$match": { "campo": "valor" } }' },
  {
    etiqueta: "Agrupar ($group)",
    texto: '{ "$group": { "_id": "$campo", "total": { "$sum": 1 } } }',
  },
  { etiqueta: "Elegir campos ($project)", texto: '{ "$project": { "campo": 1 } }' },
  { etiqueta: "Ordenar ($sort)", texto: '{ "$sort": { "campo": 1 } }' },
  { etiqueta: "Limitar ($limit)", texto: '{ "$limit": 10 }' },
  { etiqueta: "Desenrollar array ($unwind)", texto: '{ "$unwind": "$campo" }' },
  {
    etiqueta: "Combinar colección ($lookup)",
    texto:
      '{ "$lookup": { "from": "otraColeccion", "localField": "campo", "foreignField": "_id", "as": "resultado" } }',
  },
];

const props = defineProps({
  variante: {
    type: String,
    default: "filtro",
    validator: (valor) => ["filtro", "pipeline"].includes(valor),
  },
});

const emit = defineEmits(["insertar"]);

const snippets = computed(() =>
  props.variante === "pipeline" ? SNIPPETS_PIPELINE : SNIPPETS_FILTRO,
);
</script>

<style scoped>
.texto-snippet {
  font-size: 0.7rem;
  opacity: 0.7;
  white-space: normal;
}
</style>
