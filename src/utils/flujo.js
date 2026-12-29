/** Estado visual del flujo origen → destino de una operación. */
export const estadoFlujo = ({ ejecutando, ultimoResultado, completo }) => {
  if (ejecutando) return "activo";
  if (ultimoResultado) return ultimoResultado.success ? "exito" : "error";
  return completo ? "listo" : "pendiente";
};

/** Último tramo de una ruta de Linux o Windows, para mostrarla en poco espacio. */
export const nombreDeRuta = (ruta) => (ruta || "").split(/[\\/]/).filter(Boolean).pop() || "";
