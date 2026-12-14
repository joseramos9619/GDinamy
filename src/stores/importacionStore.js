import { defineStore } from "pinia";

import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";
import { agregarEntrada } from "@/services/almacenamiento/historialService";
import { ejecutarImportacion } from "@/services/mongo/importacionService";
import { seleccionarArchivoOrigen } from "@/services/sistema/dialogoService";
import { useProgresoProceso } from "@/composables/useProgresoProceso";

const estadoFormulario = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,

  archivo: "",
  formato: "json", // "json" | "csv" | "tsv"
  conCabecera: true,
  arregloJson: false,
  eliminarAntes: false,

  ejecutando: false,
  lineasConsola: [],
  ultimoResultado: null,
});

export const useImportacionStore = defineStore("importacionStore", {
  state: () => ({
    isLoading: false,
    isError: false,
    errorMensaje: "",
    ...estadoFormulario(),
  }),

  getters: {
    puedeIniciar() {
      return (
        !!this.uri && !!this.baseDatos && !!this.coleccion && !!this.archivo && !this.ejecutando
      );
    },
  },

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

    async elegirArchivo() {
      const archivo = await seleccionarArchivoOrigen("Selecciona el archivo a importar");
      if (archivo) this.archivo = archivo;
      return archivo;
    },

    async iniciarImportacion() {
      this.ejecutando = true;
      this.lineasConsola = [];
      this.ultimoResultado = null;
      this._resetError();

      const canal = `importacion://progreso/${Date.now()}`;
      const { suscribir, desuscribir } = useProgresoProceso(canal, (payload) => {
        this.lineasConsola.push(payload.linea);
      });

      const inicio = Date.now();

      try {
        await suscribir();

        const parametros = {
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
          archivo: this.archivo,
          formato: this.formato,
          conCabecera: this.conCabecera,
          arregloJson: this.arregloJson,
          eliminarAntes: this.eliminarAntes,
          canalProgreso: canal,
        };

        await ejecutarImportacion(parametros);

        this.ultimoResultado = { success: true, duracionMs: Date.now() - inicio };
        await this._registrarHistorial(this.ultimoResultado);
        return this.ultimoResultado;
      } catch (err) {
        this._setError(err);
        this.ultimoResultado = {
          success: false,
          error: this.errorMensaje,
          duracionMs: Date.now() - inicio,
        };
        await this._registrarHistorial(this.ultimoResultado);
        return this.ultimoResultado;
      } finally {
        desuscribir();
        this.ejecutando = false;
      }
    },

    async _registrarHistorial(resultado) {
      await agregarEntrada({
        id: crypto.randomUUID(),
        fecha: new Date().toISOString(),
        operacion: "importacion",
        tipo: this.formato,
        baseDatos: `${this.baseDatos}.${this.coleccion}`,
        ruta: this.archivo,
        duracionMs: resultado.duracionMs,
        estado: resultado.success ? "exito" : "error",
        error: resultado.error || null,
      });
    },
  },
});
