import { compararColecciones } from "@/services/mongo/comparacionService";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

export const getters = {
  origenIgualADestino() {
    const contexto = useContextoConexionStore();
    return (
      !!contexto.uri &&
      !!contexto.baseDatos &&
      !!contexto.coleccion &&
      contexto.uri === this.uriDestino &&
      contexto.baseDatos === this.baseDatosDestino &&
      contexto.coleccion === this.coleccionDestino
    );
  },
};

export default {
  async comparar() {
    const contexto = useContextoConexionStore();
    this._resetError();

    if (this.origenIgualADestino) {
      this._setError(
        new Error(
          "El origen y el destino son exactamente la misma colección (misma conexión, base de datos y colección); no hay nada que comparar",
        ),
      );
      return { success: false, error: this.errorMensaje };
    }

    this.isLoading = true;
    try {
      const resultado = await compararColecciones({
        uriOrigen: contexto.uri,
        baseDatosOrigen: contexto.baseDatos,
        coleccionOrigen: contexto.coleccion,
        uriDestino: this.uriDestino,
        baseDatosDestino: this.baseDatosDestino,
        coleccionDestino: this.coleccionDestino,
        limite: this.limite,
      });

      this.soloEnOrigen = resultado.soloEnOrigen;
      this.soloEnDestino = resultado.soloEnDestino;
      this.diferentes = resultado.diferentes;
      this.identicos = resultado.identicos;
      this.truncado = resultado.truncado;

      // Defaults de selección: "solo en origen" (insertar) va pre-marcado;
      // "diferentes" (reemplazar) y "solo en destino" (eliminar) no, porque
      // son las acciones más riesgosas sobre datos ya existentes en destino.
      this.seleccionSoloEnOrigen = this.soloEnOrigen.map(() => true);
      this.seleccionDiferentes = this.diferentes.map(() => false);
      this.seleccionSoloEnDestino = this.soloEnDestino.map(() => false);
      this.resultadosAplicacion = [];

      return { success: true, data: resultado };
    } catch (err) {
      this._setError(err);
      return { success: false, error: this.errorMensaje };
    } finally {
      this.isLoading = false;
    }
  },
};
