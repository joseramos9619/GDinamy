import { defineStore } from "pinia";

import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";
import { guardarContexto, obtenerContextoGuardado } from "@/services/almacenamiento/contextoService";
import { useConexionesStore } from "@/stores/conexionesStore";

const estadoSeleccion = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,
});

export const useContextoConexionStore = defineStore("contextoConexionStore", {
  state: () => ({
    isLoading: false,
    isError: false,
    errorMensaje: "",
    ...estadoSeleccion(),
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

    _persistir() {
      guardarContexto({
        conexionId: this.conexionId,
        baseDatos: this.baseDatos,
        coleccion: this.coleccion,
      }).catch(() => {});
    },

    seleccionarConexion(perfil) {
      Object.assign(this, estadoSeleccion());
      this.conexionId = perfil.id;
      this.uri = perfil.uri;
      this._persistir();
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
      this._persistir();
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
      this._persistir();
    },

    async restaurarContexto() {
      try {
        const guardado = await obtenerContextoGuardado();
        if (!guardado || !guardado.conexionId) return;

        const conexionesStore = useConexionesStore();
        await conexionesStore.cargarPerfiles();

        const perfil = conexionesStore.perfiles.find((p) => p.id === guardado.conexionId);
        if (!perfil) return;

        this.seleccionarConexion(perfil);
        await this.cargarBasesDatos();

        if (guardado.baseDatos) {
          await this.seleccionarBaseDatos(guardado.baseDatos);
        }

        if (guardado.coleccion) {
          this.seleccionarColeccion(guardado.coleccion);
        }
      } catch {
        // si algo falla, el contexto queda vacío o parcial; no debe bloquear el arranque
      }
    },
  },
});
