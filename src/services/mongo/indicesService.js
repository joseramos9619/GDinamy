import { invocar } from "@/api/tauriClient";

export const listarIndices = async ({ uri, baseDatos, coleccion }) =>
  invocar("listar_indices", { parametros: { uri, baseDatos, coleccion } });

export const crearIndice = async ({ uri, baseDatos, coleccion, claves, unico, nombre }) =>
  invocar("crear_indice", { parametros: { uri, baseDatos, coleccion, claves, unico, nombre } });

export const eliminarIndice = async ({ uri, baseDatos, coleccion, nombre }) =>
  invocar("eliminar_indice", { parametros: { uri, baseDatos, coleccion, nombre } });
