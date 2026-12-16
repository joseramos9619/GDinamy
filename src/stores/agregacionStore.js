import { defineStore } from "pinia";

import { ejecutarAgregacion } from "@/services/mongo/agregacionService";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { esJsonValido } from "@/utils/validadorJson";

const LIMITE_DEFECTO = 200;

const estadoFormulario = () => ({
  etapas: [""],
  limite: LIMITE_DEFECTO,

  resultados: [],
  truncado: false,
});

export const useAgregacionStore = defineStore("agregacionStore", {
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
      this.etapas = [""];
      this.resultados = [];
      this.truncado = false;
    },

    agregarEtapa() {
      this.etapas.push("");
    },

    quitarEtapa(indice) {
      this.etapas.splice(indice, 1);
    },

    actualizarEtapa(indice, texto) {
      this.etapas.splice(indice, 1, texto);
    },

    async ejecutar() {
      const contexto = useContextoConexionStore();
      this._resetError();

      const etapasNoVacias = this.etapas.map((etapa) => etapa.trim()).filter(Boolean);

      for (const etapa of etapasNoVacias) {
        if (!esJsonValido(etapa)) {
          this._setError(new Error('Cada etapa del pipeline debe ser un JSON válido, ej. {"$match": {}}'));
          return { success: false, error: this.errorMensaje };
        }
      }

      this.isLoading = true;
      try {
        const pipeline = etapasNoVacias.map((etapa) => JSON.parse(etapa));

        const resultado = await ejecutarAgregacion({
          uri: contexto.uri,
          baseDatos: contexto.baseDatos,
          coleccion: contexto.coleccion,
          pipeline,
          limite: this.limite,
        });

        this.resultados = resultado.documentos;
        this.truncado = resultado.truncado;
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
