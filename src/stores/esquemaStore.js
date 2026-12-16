import { defineStore } from "pinia";

import { inferirEsquema } from "@/services/mongo/esquemaService";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

const TAMANO_MUESTRA_DEFECTO = 100;

const estadoFormulario = () => ({
  tamanoMuestra: TAMANO_MUESTRA_DEFECTO,

  campos: [],
  documentosMuestreados: 0,
});

export const useEsquemaStore = defineStore("esquemaStore", {
  state: () => ({
    isLoading: false,
    isError: false,
    errorMensaje: "",
    ...estadoFormulario(),
  }),

  actions: {
    _setError(err) {
      this.isError = true;
      this.errorMensaje = err?.message || "Error inesperado";
    },

    _resetError() {
      this.isError = false;
      this.errorMensaje = "";
    },

    reiniciarParaNuevaColeccion() {
      this.campos = [];
      this.documentosMuestreados = 0;
    },

    async analizar() {
      const contexto = useContextoConexionStore();
      this.isLoading = true;
      this._resetError();
      try {
        const resultado = await inferirEsquema({
          uri: contexto.uri,
          baseDatos: contexto.baseDatos,
          coleccion: contexto.coleccion,
          tamanoMuestra: this.tamanoMuestra,
        });
        this.campos = resultado.campos;
        this.documentosMuestreados = resultado.documentosMuestreados;
        return { success: true, data: resultado };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },
  },
});
