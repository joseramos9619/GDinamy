import { invocar } from "@/api/tauriClient";

export const ejecutarExportacion = async (parametros) => invocar("run_export", { parametros });
