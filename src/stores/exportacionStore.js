import { defineStore } from "pinia";

import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";
import { agregarEntrada } from "@/services/almacenamiento/historialService";
import { ejecutarExportacion } from "@/services/mongo/exportacionService";
import { esJsonValido } from "@/utils/validadorJson";
import { seleccionarArchivoDestino } from "@/services/sistema/dialogoService";
import { useProgresoProceso } from "@/composables/useProgresoProceso";

const estadoFormulario = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,

  archivo: "",
  formato: "json", // "json" | "csv"
  camposTexto: "", // nombres de campos separados por coma; obligatorio si formato === "csv"
  consultaTexto: "", // filtro JSON opcional
  arregloJson: false,
  formatoLegible: false,

  ejecutando: false,
  lineasConsola: [],
  ultimoResultado: null,
});

export const useExportacionStore = defineStore("exportacionStore", {
  state: () => ({
    isLoading: false,
    isError: false,
    errorMensaje: "",
    ...estadoFormulario(),
  }),

  getters: {
    campos() {
      return this.camposTexto
        .split(",")
        .map((campo) => campo.trim())
        .filter(Boolean);
    },

    puedeIniciar() {
      if (!this.uri || !this.baseDatos || !this.coleccion || !this.archivo) return false;
      if (this.ejecutando) return false;
      if (this.formato === "csv" && this.campos.length === 0) return false;
      if (!esJsonValido(this.consultaTexto)) return false;
      return true;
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
      const archivo = await seleccionarArchivoDestino(
        "Selecciona dónde guardar el archivo exportado",
        this.formato,
      );
      if (archivo) this.archivo = archivo;
      return archivo;
    },

    async iniciarExportacion() {
      this.ejecutando = true;
      this.lineasConsola = [];
      this.ultimoResultado = null;
      this._resetError();

      if (!esJsonValido(this.consultaTexto)) {
        this._setError(new Error("El filtro de consulta no es un JSON válido"));
        this.ejecutando = false;
        return { success: false, error: this.errorMensaje };
      }

      const canal = `exportacion://progreso/${Date.now()}`;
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
          campos: this.formato === "csv" ? this.campos : null,
          consulta: this.consultaTexto.trim() ? JSON.parse(this.consultaTexto) : null,
          arregloJson: this.arregloJson,
          formatoLegible: this.formatoLegible,
          canalProgreso: canal,
        };

        await ejecutarExportacion(parametros);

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
        operacion: "exportacion",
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
