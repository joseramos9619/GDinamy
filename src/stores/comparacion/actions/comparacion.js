import { compararColecciones } from "@/services/mongo/comparacionService";

export const getters = {
  origenIgualADestino() {
    return (
      !!this.uriOrigen &&
      !!this.baseDatosOrigen &&
      !!this.coleccionOrigen &&
      this.uriOrigen === this.uriDestino &&
      this.baseDatosOrigen === this.baseDatosDestino &&
      this.coleccionOrigen === this.coleccionDestino
    );
  },
};

export default {
  async comparar() {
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
        uriOrigen: this.uriOrigen,
        baseDatosOrigen: this.baseDatosOrigen,
        coleccionOrigen: this.coleccionOrigen,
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
