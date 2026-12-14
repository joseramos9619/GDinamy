import { invocar } from "@/api/tauriClient";

export const ejecutarAgregacion = async ({ uri, baseDatos, coleccion, pipeline, limite }) =>
  invocar("ejecutar_agregacion", { uri, baseDatos, coleccion, pipeline, limite });
