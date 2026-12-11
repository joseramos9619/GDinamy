import { defineStore } from "pinia";

import {
  crearIndice as crearIndiceRemoto,
  eliminarIndice as eliminarIndiceRemoto,
  listarIndices,
} from "@/services/mongo/indicesService";
import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";
import { esJsonValido, esObjetoJsonVacio } from "@/utils/validadorJson";

const estadoFormulario = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,

  indices: [],

  clavesTexto: "",
  nombreTexto: "",
  unico: false,
});

export const useIndicesStore = defineStore("indicesStore", {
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
      this.indices = [];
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
      return this.cargarIndices();
    },

    async cargarIndices() {
      this.isLoading = true;
      this._resetError();
      try {
        this.indices = await listarIndices({
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
        });
        return { success: true, data: this.indices };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },

    async crearIndice() {
      this._resetError();

      if (!esJsonValido(this.clavesTexto) || !this.clavesTexto.trim()) {
        this._setError(new Error('Las claves del índice deben ser un JSON válido, ej. {"campo": 1}'));
        return { success: false, error: this.errorMensaje };
      }

      if (esObjetoJsonVacio(this.clavesTexto)) {
        this._setError(new Error("Las claves del índice no pueden estar vacías"));
        return { success: false, error: this.errorMensaje };
      }

      this.isLoading = true;
      try {
        const claves = JSON.parse(this.clavesTexto);
        const nombre = this.nombreTexto.trim() ? this.nombreTexto.trim() : null;

        await crearIndiceRemoto({
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
          claves,
          unico: this.unico,
          nombre,
        });

        this.clavesTexto = "";
        this.nombreTexto = "";
        this.unico = false;

        await this.cargarIndices();
        return { success: true };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },

    async eliminarIndice(nombre) {
      this._resetError();
      this.isLoading = true;
      try {
        await eliminarIndiceRemoto({
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
          nombre,
        });

        await this.cargarIndices();
        return { success: true };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },
  },
});
