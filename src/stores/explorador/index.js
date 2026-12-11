import { defineStore } from "pinia";

import state from "./state";
import busquedaActions from "./actions/busqueda";
import documentoActions from "./actions/documento";
import navegacionActions from "./actions/navegacion";
import utilidadesActions from "./actions/utilidades";

export const useExploradorStore = defineStore("exploradorStore", {
  state,
  actions: {
    ...utilidadesActions,
    ...navegacionActions,
    ...busquedaActions,
    ...documentoActions,
  },
});
