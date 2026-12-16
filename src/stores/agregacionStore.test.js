import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/agregacionService", () => ({
  ejecutarAgregacion: vi.fn(),
}));

import { ejecutarAgregacion } from "@/services/mongo/agregacionService";

import { useAgregacionStore } from "@/stores/agregacionStore";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

const prepararStore = () => {
  const store = useAgregacionStore();
  const contexto = useContextoConexionStore();
  contexto.uri = "mongodb://localhost:27017";
  contexto.baseDatos = "gdinamy_test";
  contexto.coleccion = "usuarios";
  return store;
};

describe("useAgregacionStore - ejecutar", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("una ejecución exitosa llama al servicio con el pipeline parseado y actualiza resultados/truncado", async () => {
    const documentos = [{ _id: { $oid: "abc123" }, total: 10 }];
    ejecutarAgregacion.mockResolvedValue({ documentos, truncado: false });

    const store = prepararStore();
    store.etapas = ['{"$match": {"estado": "activo"}}', '{"$group": {"_id": "$estado", "total": {"$sum": 1}}}'];
    store.limite = 200;

    const resultado = await store.ejecutar();

    expect(resultado.success).toBe(true);
    expect(ejecutarAgregacion).toHaveBeenCalledWith({
      uri: "mongodb://localhost:27017",
      baseDatos: "gdinamy_test",
      coleccion: "usuarios",
      pipeline: [{ $match: { estado: "activo" } }, { $group: { _id: "$estado", total: { $sum: 1 } } }],
      limite: 200,
    });
    expect(store.resultados).toEqual(documentos);
    expect(store.truncado).toBe(false);
    expect(store.isError).toBe(false);
  });

  it("un resultado truncado se refleja en store.truncado", async () => {
    const documentos = [{ _id: { $oid: "abc123" } }];
    ejecutarAgregacion.mockResolvedValue({ documentos, truncado: true });

    const store = prepararStore();
    store.etapas = ['{"$match": {}}'];

    const resultado = await store.ejecutar();

    expect(resultado.success).toBe(true);
    expect(store.truncado).toBe(true);
    expect(store.resultados).toEqual(documentos);
  });

  it("un error del servicio se propaga y queda reflejado en isError/errorMensaje", async () => {
    ejecutarAgregacion.mockRejectedValue(new Error("No se pudo ejecutar la agregación"));

    const store = prepararStore();
    store.etapas = ['{"$match": {}}'];

    const resultado = await store.ejecutar();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("No se pudo ejecutar la agregación");
  });

  it("una etapa con JSON inválido no llama al servicio y setea un error", async () => {
    const store = prepararStore();
    store.etapas = ['{"$match": {}}', "{invalido"];

    const resultado = await store.ejecutar();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBeTruthy();
    expect(ejecutarAgregacion).not.toHaveBeenCalled();
  });
});

describe("useAgregacionStore - reiniciarParaNuevaColeccion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("resetea etapas/resultados/truncado pero preserva limite y el contexto compartido", () => {
    const store = prepararStore();
    const contexto = useContextoConexionStore();

    store.limite = 999;
    store.etapas = ['{"$match": {}}', '{"$group": {}}'];
    store.resultados = [{ _id: "a1" }];
    store.truncado = true;

    store.reiniciarParaNuevaColeccion();

    expect(store.etapas).toEqual([""]);
    expect(store.resultados).toEqual([]);
    expect(store.truncado).toBe(false);
    expect(store.limite).toBe(999);

    // El contexto compartido no vive en este store: no debe verse afectado.
    expect(contexto.uri).toBe("mongodb://localhost:27017");
    expect(contexto.baseDatos).toBe("gdinamy_test");
    expect(contexto.coleccion).toBe("usuarios");
  });
});
