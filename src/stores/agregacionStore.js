import { defineStore } from "pinia";

import { ejecutarAgregacion } from "@/services/mongo/agregacionService";
import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";
import { esJsonValido } from "@/utils/validadorJson";

const LIMITE_DEFECTO = 200;

const estadoFormulario = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,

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

    reiniciarFormulario() {
      Object.assign(this, estadoFormulario());
    },

    seleccionarConexion(perfil) {
      this.reiniciarFormulario();
      this.conexionId = perfil.id;
      this.uri = perfil.uri;
    },

    async cargarBasesDatos() {
      this.isLoading = true;
      this._resetError();
      try {
        this.basesDatos = await obtenerBasesDatos(this.uri);
        return { success: true, data: this.basesDatos };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },

    async seleccionarBaseDatos(nombreBase) {
      this.baseDatos = nombreBase;
      this.coleccion = null;
      this.resultados = [];
      this.truncado = false;
      this.isLoading = true;
      this._resetError();
      try {
        this.colecciones = await obtenerColecciones(this.uri, nombreBase);
        return { success: true, data: this.colecciones };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },

    seleccionarColeccion(nombreColeccion) {
      this.coleccion = nombreColeccion;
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
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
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
