import { estadoComparacion, estadoDestino, estadoOrigen } from "../state";

export default {
  _setError(err) {
    this.isError = true;
    this.errorMensaje = err?.message || "Error inesperado";
  },

  _resetError() {
    this.isError = false;
    this.errorMensaje = "";
  },

  _limpiarResultados() {
    Object.assign(this, estadoComparacion());
  },

  reiniciarTodo() {
    Object.assign(this, estadoOrigen(), estadoDestino(), estadoComparacion());
    this.limite = null;
    this._resetError();
  },
};
