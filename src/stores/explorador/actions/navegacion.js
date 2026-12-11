import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";

export default {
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
};
