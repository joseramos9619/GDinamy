import { defineStore } from "pinia";

import {
  crearIndice as crearIndiceRemoto,
  eliminarIndice as eliminarIndiceRemoto,
  listarIndices,
} from "@/services/mongo/indicesService";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { esJsonValido, esObjetoJsonVacio } from "@/utils/validadorJson";

const estadoFormulario = () => ({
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

    reiniciarParaNuevaColeccion() {
      Object.assign(this, estadoFormulario());
    },

    async cargarIndices() {
      const contexto = useContextoConexionStore();
      this.isLoading = true;
      this._resetError();
      try {
        this.indices = await listarIndices({
          uri: contexto.uri,
          baseDatos: contexto.baseDatos,
          coleccion: contexto.coleccion,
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
      const contexto = useContextoConexionStore();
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
          uri: contexto.uri,
          baseDatos: contexto.baseDatos,
          coleccion: contexto.coleccion,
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
      const contexto = useContextoConexionStore();
      this._resetError();
      this.isLoading = true;
      try {
        await eliminarIndiceRemoto({
          uri: contexto.uri,
          baseDatos: contexto.baseDatos,
          coleccion: contexto.coleccion,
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
