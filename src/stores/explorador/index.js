import { defineStore } from "pinia";

import state from "./state";
import busquedaActions from "./actions/busqueda";
import documentoActions from "./actions/documento";
import utilidadesActions from "./actions/utilidades";

export const useExploradorStore = defineStore("exploradorStore", {
  state,
  actions: {
    ...utilidadesActions,
    ...busquedaActions,
    ...documentoActions,
  },
});
