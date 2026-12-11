import { open, save } from "@tauri-apps/plugin-dialog";

export const seleccionarCarpeta = async (titulo) =>
  open({ directory: true, multiple: false, title: titulo });

export const seleccionarArchivoOrigen = async (titulo) =>
  open({
    directory: false,
    multiple: false,
    title: titulo,
    filters: [{ name: "Datos", extensions: ["json", "csv", "tsv"] }],
  });

export const seleccionarArchivoDestino = async (titulo, formato) =>
  save({
    title: titulo,
    filters: [{ name: "Datos", extensions: [formato] }],
  });
