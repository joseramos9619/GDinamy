import { estadoDestino } from "../state";
import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";

export default {
  seleccionarConexionDestino(perfil) {
    Object.assign(this, estadoDestino());
    this.limpiarResultados();
    this.conexionIdDestino = perfil.id;
    this.uriDestino = perfil.uri;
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

  async seleccionarBaseDatosDestino(nombreBase) {
    this.baseDatosDestino = nombreBase;
    this.coleccionDestino = null;
    this.limpiarResultados();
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

  seleccionarColeccionDestino(nombreColeccion) {
    this.coleccionDestino = nombreColeccion;
    this.limpiarResultados();
  },
};
