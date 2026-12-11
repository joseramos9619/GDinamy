import { invocar } from "@/api/tauriClient";

export const inferirEsquema = async ({ uri, baseDatos, coleccion, tamanoMuestra }) =>
  invocar("inferir_esquema", { uri, baseDatos, coleccion, tamanoMuestra });
