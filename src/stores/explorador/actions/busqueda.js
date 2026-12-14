import { buscarDocumentos } from "@/services/mongo/documentosService";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";
import { esJsonValido } from "@/utils/validadorJson";

export default {
  async buscar() {
    const contexto = useContextoConexionStore();
    this._resetError();

    if (!esJsonValido(this.filtroTexto)) {
      this._setError(new Error("El filtro no es un JSON válido"));
      return { success: false, error: this.errorMensaje };
    }

    this.isLoading = true;
    try {
      const filtro =
        this.filtroTexto && this.filtroTexto.trim() ? JSON.parse(this.filtroTexto) : undefined;

      const proyeccion = this.proyeccionTexto
        .split(",")
        .map((campo) => campo.trim())
        .filter(Boolean);

      const resultado = await buscarDocumentos({
        uri: contexto.uri,
        baseDatos: contexto.baseDatos,
        coleccion: contexto.coleccion,
        filtro,
        pagina: this.pagina,
        tamanoPagina: this.tamanoPagina,
        proyeccion: proyeccion.length ? proyeccion : undefined,
        ordenCampo: this.ordenCampo.trim() || null,
        ordenAscendente: this.ordenAscendente,
      });

      this.documentos = resultado.documentos;
      this.total = resultado.total;
      return { success: true, data: resultado };
    } catch (err) {
      this._setError(err);
      return { success: false, error: this.errorMensaje };
    } finally {
      this.isLoading = false;
    }
  },

  async cambiarFiltro(nuevoTexto) {
    this.filtroTexto = nuevoTexto;
    this.pagina = 0;
    return this.buscar();
  },

  async cambiarProyeccion(nuevoTexto) {
    this.proyeccionTexto = nuevoTexto;
    this.pagina = 0;
    return this.buscar();
  },

  async cambiarOrden(campo, ascendente) {
    this.ordenCampo = campo;
    this.ordenAscendente = ascendente;
    this.pagina = 0;
    return this.buscar();
  },

  async irAPaginaSiguiente() {
    if ((this.pagina + 1) * this.tamanoPagina < this.total) {
      this.pagina += 1;
      return this.buscar();
    }
    return { success: false };
  },

  async irAPaginaAnterior() {
    if (this.pagina > 0) {
      this.pagina -= 1;
      return this.buscar();
    }
    return { success: false };
  },
};
