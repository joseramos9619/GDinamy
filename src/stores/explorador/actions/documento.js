import {
  actualizarDocumento,
  eliminarDocumento as eliminarDocumentoRemoto,
  insertarDocumento,
} from "@/services/mongo/documentosService";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { esJsonValido } from "@/utils/validadorJson";

export default {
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

  async guardarDocumentoEditando(texto) {
    const contexto = useContextoConexionStore();
    this._resetError();

    if (!esJsonValido(texto)) {
      this._setError(new Error("El documento no es un JSON válido"));
      return { success: false, error: this.errorMensaje };
    }

    this.isLoading = true;
    try {
      const documento = JSON.parse(texto);

      if (this.esDocumentoNuevo) {
        await insertarDocumento({
          uri: contexto.uri,
          baseDatos: contexto.baseDatos,
          coleccion: contexto.coleccion,
          documento,
        });
      } else {
        await actualizarDocumento({
          uri: contexto.uri,
          baseDatos: contexto.baseDatos,
          coleccion: contexto.coleccion,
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
    const contexto = useContextoConexionStore();
    this._resetError();
    this.isLoading = true;
    try {
      await eliminarDocumentoRemoto({
        uri: contexto.uri,
        baseDatos: contexto.baseDatos,
        coleccion: contexto.coleccion,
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
};
