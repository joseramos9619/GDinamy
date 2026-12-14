import { estadoFormulario } from "../state";

export default {
  _setError(err) {
    this.isError = true;
    this.errorMensaje = err?.message || "Error inesperado";
  },

  _resetError() {
    this.isError = false;
    this.errorMensaje = "";
  },

  reiniciarParaNuevaColeccion() {
    Object.assign(this, estadoFormulario());
  },
};
