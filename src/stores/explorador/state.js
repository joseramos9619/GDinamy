const TAMANO_PAGINA_DEFECTO = 25;

export const estadoFormulario = () => ({
  conexionId: null,
  uri: "",
  basesDatos: [],
  baseDatos: null,
  colecciones: [],
  coleccion: null,

  filtroTexto: "",
  proyeccionTexto: "", // campos a mostrar separados por coma; vacío = todos
  ordenCampo: "", // vacío = _id (igual que hoy)
  ordenAscendente: true,
  pagina: 0,
  tamanoPagina: TAMANO_PAGINA_DEFECTO,
  documentos: [],
  total: 0,

  documentoEditando: null,
  documentoOriginal: null,
  esDocumentoNuevo: false,
});

export default () => ({
  isLoading: false,
  isError: false,
  errorMensaje: "",
  ...estadoFormulario(),
});
