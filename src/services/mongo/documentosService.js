import { invocar } from "@/api/tauriClient";

export const buscarDocumentos = async ({ uri, baseDatos, coleccion, filtro, pagina, tamanoPagina }) =>
  invocar("buscar_documentos", { uri, baseDatos, coleccion, filtro, pagina, tamanoPagina });

export const insertarDocumento = async ({ uri, baseDatos, coleccion, documento }) =>
  invocar("insertar_documento", { uri, baseDatos, coleccion, documento });

export const actualizarDocumento = async ({ uri, baseDatos, coleccion, id, documento }) =>
  invocar("actualizar_documento", { uri, baseDatos, coleccion, id, documento });

export const eliminarDocumentoRemoto = async ({ uri, baseDatos, coleccion, id }) =>
  invocar("eliminar_documento", { uri, baseDatos, coleccion, id });
