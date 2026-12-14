import { invocar } from "@/api/tauriClient";

export const buscarDocumentos = async ({
  uri,
  baseDatos,
  coleccion,
  filtro,
  pagina,
  tamanoPagina,
  proyeccion,
  ordenCampo,
  ordenAscendente,
}) =>
  invocar("buscar_documentos", {
    parametros: {
      uri,
      baseDatos,
      coleccion,
      filtro,
      pagina,
      tamanoPagina,
      proyeccion,
      ordenCampo,
      ordenAscendente,
    },
  });

export const insertarDocumento = async ({ uri, baseDatos, coleccion, documento }) =>
  invocar("insertar_documento", { parametros: { uri, baseDatos, coleccion, documento } });

export const actualizarDocumento = async ({ uri, baseDatos, coleccion, id, documento }) =>
  invocar("actualizar_documento", { parametros: { uri, baseDatos, coleccion, id, documento } });

export const eliminarDocumento = async ({ uri, baseDatos, coleccion, id }) =>
  invocar("eliminar_documento", { parametros: { uri, baseDatos, coleccion, id } });
