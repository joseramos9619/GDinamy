export const estadoOrigen = () => ({
  conexionIdOrigen: null,
  uriOrigen: "",
  basesDatosOrigen: [],
  baseDatosOrigen: null,
  coleccionesOrigen: [],
  coleccionOrigen: null,
});

export const estadoDestino = () => ({
  conexionIdDestino: null,
  uriDestino: "",
  basesDatosDestino: [],
  baseDatosDestino: null,
  coleccionesDestino: [],
  coleccionDestino: null,
});

// Resultado de la última comparación y la selección de checkboxes asociada.
// Separado de `limite`, que es un parámetro de entrada que el usuario puede
// fijar antes de elegir conexión/colección y que no debería perderse cada vez
// que cambia una selección.
export const estadoComparacion = () => ({
  soloEnOrigen: [],
  soloEnDestino: [],
  diferentes: [],
  identicos: 0,
  truncado: false,

  seleccionSoloEnOrigen: [],
  seleccionDiferentes: [],
  seleccionSoloEnDestino: [],

  resultadosAplicacion: [],
});

export default () => ({
  isLoading: false,
  isError: false,
  errorMensaje: "",
  limite: null,
  ...estadoOrigen(),
  ...estadoDestino(),
  ...estadoComparacion(),
});
