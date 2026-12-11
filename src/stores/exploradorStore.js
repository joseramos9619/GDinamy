import { defineStore } from "pinia";

import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";
import {
  actualizarDocumento,
  buscarDocumentos,
  eliminarDocumentoRemoto,
  insertarDocumento,
} from "@/services/mongo/documentosService";
import { esJsonValido } from "@/utils/validadorJson";

const TAMANO_PAGINA_DEFECTO = 25;

const estadoFormulario = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,

  filtroTexto: "",
  pagina: 0,
  tamanoPagina: TAMANO_PAGINA_DEFECTO,
  documentos: [],
  total: 0,

  documentoEditando: null,
  documentoOriginal: null,
  esDocumentoNuevo: false,
});

export const useExploradorStore = defineStore("exploradorStore", {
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
      this.filtroTexto = "";
      this.documentos = [];
      this.total = 0;
      this.pagina = 0;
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
      this.filtroTexto = "";
      this.pagina = 0;
      return this.buscar();
    },

    async buscar() {
      this._resetError();

      if (!esJsonValido(this.filtroTexto)) {
        this._setError(new Error("El filtro no es un JSON válido"));
        return { success: false, error: this.errorMensaje };
      }

      this.isLoading = true;
      try {
        const filtro =
          this.filtroTexto && this.filtroTexto.trim() ? JSON.parse(this.filtroTexto) : undefined;

        const resultado = await buscarDocumentos({
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
          filtro,
          pagina: this.pagina,
          tamanoPagina: this.tamanoPagina,
        });

        this.documentos = resultado.documentos;
        this.total = resultado.total;
        return { success: true, data: resultado };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },

    async cambiarFiltro(nuevoTexto) {
      this.filtroTexto = nuevoTexto;
      this.pagina = 0;
      return this.buscar();
    },

    async irAPaginaSiguiente() {
      if ((this.pagina + 1) * this.tamanoPagina < this.total) {
        this.pagina += 1;
        return this.buscar();
      }
      return { success: false };
    },

    async irAPaginaAnterior() {
      if (this.pagina > 0) {
        this.pagina -= 1;
        return this.buscar();
      }
      return { success: false };
    },

    abrirDocumentoNuevo() {
      this.documentoEditando = "{}";
      this.documentoOriginal = null;
      this.esDocumentoNuevo = true;
    },

    abrirDocumentoExistente(doc) {
      this.documentoEditando = JSON.stringify(doc, null, 2);
      this.documentoOriginal = doc;
      this.esDocumentoNuevo = false;
    },

    cerrarDocumento() {
      this.documentoEditando = null;
      this.documentoOriginal = null;
      this.esDocumentoNuevo = false;
    },

    async guardarDocumentoEditando() {
      this._resetError();

      if (!esJsonValido(this.documentoEditando)) {
        this._setError(new Error("El documento no es un JSON válido"));
        return { success: false, error: this.errorMensaje };
      }

      this.isLoading = true;
      try {
        const documento = JSON.parse(this.documentoEditando);

        if (this.esDocumentoNuevo) {
          await insertarDocumento({
            uri: this.uri,
            baseDatos: this.baseDatos,
            coleccion: this.coleccion,
            documento,
          });
        } else {
          await actualizarDocumento({
            uri: this.uri,
            baseDatos: this.baseDatos,
            coleccion: this.coleccion,
            id: this.documentoOriginal?._id,
            documento,
          });
        }

        await this.buscar();
        this.cerrarDocumento();
        return { success: true };
      } catch (err) {
        this._setError(err);
        return { success: false, error: this.errorMensaje };
      } finally {
        this.isLoading = false;
      }
    },

    async eliminarDocumento(doc) {
      this._resetError();
      this.isLoading = true;
      try {
        await eliminarDocumentoRemoto({
          uri: this.uri,
          baseDatos: this.baseDatos,
          coleccion: this.coleccion,
          id: doc._id,
        });

        await this.buscar();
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
