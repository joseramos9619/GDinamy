import { load } from "@tauri-apps/plugin-store";

let almacen = null;

const obtenerAlmacen = async () => {
  if (!almacen) {
    almacen = await load("contexto.json", { autoSave: true });
  }
  return almacen;
};

export const obtenerContextoGuardado = async () => {
  const store = await obtenerAlmacen();
  return (await store.get("contexto")) || null;
};

export const guardarContexto = async ({ conexionId, baseDatos, coleccion }) => {
  const store = await obtenerAlmacen();
  await store.set("contexto", { conexionId, baseDatos, coleccion });
};
