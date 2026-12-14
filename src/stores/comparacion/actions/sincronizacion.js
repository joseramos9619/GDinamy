import { aplicarSincronizacion as aplicarSincronizacionRemoto } from "@/services/mongo/comparacionService";

export const getters = {
  operaciones() {
    const operaciones = [];

    this.soloEnOrigen.forEach((documento, indice) => {
      if (this.seleccionSoloEnOrigen[indice]) {
        operaciones.push({ id: documento._id, accion: "insertar", documento });
      }
    });

    this.diferentes.forEach((entrada, indice) => {
      if (this.seleccionDiferentes[indice]) {
        operaciones.push({ id: entrada.id, accion: "reemplazar", documento: entrada.origen });
      }
    });

    this.soloEnDestino.forEach((documento, indice) => {
      if (this.seleccionSoloEnDestino[indice]) {
        operaciones.push({ id: documento._id, accion: "eliminar", documento: null });
      }
    });

    return operaciones;
  },

  puedeAplicar() {
    return !this.truncado && this.operaciones.length > 0;
  },
};

export default {
  alternarSeleccionSoloEnOrigen(indice) {
    this.seleccionSoloEnOrigen.splice(indice, 1, !this.seleccionSoloEnOrigen[indice]);
  },

  alternarSeleccionDiferente(indice) {
    this.seleccionDiferentes.splice(indice, 1, !this.seleccionDiferentes[indice]);
  },

  alternarSeleccionSoloEnDestino(indice) {
    this.seleccionSoloEnDestino.splice(indice, 1, !this.seleccionSoloEnDestino[indice]);
  },

  async aplicarSincronizacion() {
    this._resetError();
    this.isLoading = true;
    try {
      const resultado = await aplicarSincronizacionRemoto({
        uriDestino: this.uriDestino,
        baseDatosDestino: this.baseDatosDestino,
        coleccionDestino: this.coleccionDestino,
        operaciones: this.operaciones,
      });

      // El destino ya cambió apenas el backend terminó de aplicar (haya o no
      // fallos puntuales dentro del resultado), así que el diff mostrado y la
      // selección de checkboxes quedan desactualizados: los limpiamos para no
      // permitir un segundo "aplicar" sobre datos que ya no coinciden con lo
      // comparado. Se limpia todo salvo `resultadosAplicacion`, que se fija
      // después con el resultado real.
      this._limpiarResultados();
      this.resultadosAplicacion = resultado;

      return { success: true, data: resultado };
    } catch (err) {
      this._setError(err);
      return { success: false, error: this.errorMensaje };
    } finally {
      this.isLoading = false;
    }
  },
};
