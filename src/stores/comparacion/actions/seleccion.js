import { estadoDestino, estadoOrigen } from "../state";
import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";

export default {
  seleccionarConexionOrigen(perfil) {
    Object.assign(this, estadoOrigen());
    this._limpiarResultados();
    this.conexionIdOrigen = perfil.id;
    this.uriOrigen = perfil.uri;
  },

  seleccionarConexionDestino(perfil) {
    Object.assign(this, estadoDestino());
    this._limpiarResultados();
    this.conexionIdDestino = perfil.id;
    this.uriDestino = perfil.uri;
  },

  async cargarBasesDatosOrigen() {
    this.isLoading = true;
    this._resetError();
    try {
      this.basesDatosOrigen = await obtenerBasesDatos(this.uriOrigen);
      return { success: true, data: this.basesDatosOrigen };
    } catch (err) {
      this._setError(err);
      return { success: false, error: this.errorMensaje };
    } finally {
      this.isLoading = false;
    }
  },

  async cargarBasesDatosDestino() {
    this.isLoading = true;
    this._resetError();
    try {
      this.basesDatosDestino = await obtenerBasesDatos(this.uriDestino);
      return { success: true, data: this.basesDatosDestino };
    } catch (err) {
      this._setError(err);
      return { success: false, error: this.errorMensaje };
    } finally {
      this.isLoading = false;
    }
  },

  async seleccionarBaseDatosOrigen(nombreBase) {
    this.baseDatosOrigen = nombreBase;
    this.coleccionOrigen = null;
    this._limpiarResultados();
    this.isLoading = true;
    this._resetError();
    try {
      this.coleccionesOrigen = await obtenerColecciones(this.uriOrigen, nombreBase);
      return { success: true, data: this.coleccionesOrigen };
    } catch (err) {
      this._setError(err);
      return { success: false, error: this.errorMensaje };
    } finally {
      this.isLoading = false;
    }
  },

  async seleccionarBaseDatosDestino(nombreBase) {
    this.baseDatosDestino = nombreBase;
    this.coleccionDestino = null;
    this._limpiarResultados();
    this.isLoading = true;
    this._resetError();
    try {
      this.coleccionesDestino = await obtenerColecciones(this.uriDestino, nombreBase);
      return { success: true, data: this.coleccionesDestino };
    } catch (err) {
      this._setError(err);
      return { success: false, error: this.errorMensaje };
    } finally {
      this.isLoading = false;
    }
  },

  seleccionarColeccionOrigen(nombreColeccion) {
    this.coleccionOrigen = nombreColeccion;
    this._limpiarResultados();
  },

  seleccionarColeccionDestino(nombreColeccion) {
    this.coleccionDestino = nombreColeccion;
    this._limpiarResultados();
  },
};
