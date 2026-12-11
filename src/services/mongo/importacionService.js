import { invocar } from "@/api/tauriClient";

export const ejecutarImportacion = async (parametros) => invocar("run_import", { parametros });
