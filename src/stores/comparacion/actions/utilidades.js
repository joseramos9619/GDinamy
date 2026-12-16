import { estadoComparacion, estadoDestino } from "../state";

export default {
  _setError(err) {
    this.isError = true;
    this.errorMensaje = err?.message || "Error inesperado";
  },

  _resetError() {
    this.isError = false;
    this.errorMensaje = "";
  },

  limpiarResultados() {
    Object.assign(this, estadoComparacion());
  },

  reiniciarTodo() {
    Object.assign(this, estadoDestino(), estadoComparacion());
    this.limite = null;
    this._resetError();
  },
};
