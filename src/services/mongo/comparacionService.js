import { invocar } from "@/api/tauriClient";

export const compararColecciones = async ({
  uriOrigen,
  baseDatosOrigen,
  coleccionOrigen,
  uriDestino,
  baseDatosDestino,
  coleccionDestino,
  limite,
}) =>
  invocar("comparar_colecciones", {
    uriOrigen,
    baseDatosOrigen,
    coleccionOrigen,
    uriDestino,
    baseDatosDestino,
    coleccionDestino,
    limite,
  });

export const aplicarSincronizacion = async ({
  uriDestino,
  baseDatosDestino,
  coleccionDestino,
  operaciones,
}) => invocar("aplicar_sincronizacion", { uriDestino, baseDatosDestino, coleccionDestino, operaciones });
