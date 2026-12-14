import { invocar } from "@/api/tauriClient";

export const listarIndices = async ({ uri, baseDatos, coleccion }) =>
  invocar("listar_indices", { uri, baseDatos, coleccion });

export const crearIndice = async ({ uri, baseDatos, coleccion, claves, unico, nombre }) =>
  invocar("crear_indice", { uri, baseDatos, coleccion, claves, unico, nombre });

export const eliminarIndice = async ({ uri, baseDatos, coleccion, nombre }) =>
  invocar("eliminar_indice", { uri, baseDatos, coleccion, nombre });
