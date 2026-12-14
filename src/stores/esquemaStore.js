import { defineStore } from "pinia";

import { inferirEsquema } from "@/services/mongo/esquemaService";
import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";

const TAMANO_MUESTRA_DEFECTO = 100;

const estadoFormulario = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,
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
      this.campos = [];
      this.documentosMuestreados = 0;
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

    async seleccionarColeccion(nombreColeccion) {
      this.coleccion = nombreColeccion;
      return this.analizar();
    },

    async analizar() {
      this.isLoading = true;
      this._resetError();
      try {
        const resultado = await inferirEsquema({
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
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
