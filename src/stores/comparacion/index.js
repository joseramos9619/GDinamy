import { defineStore } from "pinia";

import state from "./state";
import comparacionActions, { getters as comparacionGetters } from "./actions/comparacion";
import seleccionActions from "./actions/seleccion";
import sincronizacionActions, { getters as sincronizacionGetters } from "./actions/sincronizacion";
import utilidadesActions from "./actions/utilidades";

export const useComparacionStore = defineStore("comparacionStore", {
  state,
  getters: {
    ...comparacionGetters,
    ...sincronizacionGetters,
  },
  actions: {
    ...utilidadesActions,
    ...seleccionActions,
    ...comparacionActions,
    ...sincronizacionActions,
  },
});
