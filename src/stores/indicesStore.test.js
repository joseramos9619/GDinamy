import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/indicesService", () => ({
  crearIndice: vi.fn(),
  eliminarIndice: vi.fn(),
  listarIndices: vi.fn(),
}));

import {
  crearIndice as crearIndiceRemoto,
  eliminarIndice as eliminarIndiceRemoto,
  listarIndices,
} from "@/services/mongo/indicesService";

import { useIndicesStore } from "@/stores/indicesStore";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

describe("useIndicesStore - cargarIndices", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("actualiza la lista de índices tras cargar", async () => {
    const indices = [
      { nombre: "_id_", claves: { _id: 1 }, unico: false },
      { nombre: "email_1", claves: { email: 1 }, unico: true },
    ];
    listarIndices.mockResolvedValue(indices);

    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";

    const resultado = await store.cargarIndices();

    expect(resultado.success).toBe(true);
    expect(store.indices).toEqual(indices);
    expect(store.isError).toBe(false);
    expect(listarIndices).toHaveBeenCalledWith({
      uri: "mongodb://localhost:27017",
      baseDatos: "gdinamy_test",
      coleccion: "usuarios",
    });
  });
});

describe("useIndicesStore - crearIndice", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("no llama al servicio y marca isError cuando clavesTexto es JSON inválido", async () => {
    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";
    store.clavesTexto = "{campo: 1}";

    const resultado = await store.crearIndice();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(crearIndiceRemoto).not.toHaveBeenCalled();
  });

  it("no llama al servicio y marca isError cuando clavesTexto es un objeto JSON vacío", async () => {
    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";
    store.clavesTexto = "{}";

    const resultado = await store.crearIndice();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(crearIndiceRemoto).not.toHaveBeenCalled();
  });

  it("no llama al servicio y marca isError cuando clavesTexto está vacío", async () => {
    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";
    store.clavesTexto = "";

    const resultado = await store.crearIndice();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(crearIndiceRemoto).not.toHaveBeenCalled();
  });

  it("crea el índice y recarga la lista cuando clavesTexto es válido", async () => {
    crearIndiceRemoto.mockResolvedValue({ nombre: "email_1", claves: { email: 1 }, unico: true });
    listarIndices.mockResolvedValue([
      { nombre: "_id_", claves: { _id: 1 }, unico: false },
      { nombre: "email_1", claves: { email: 1 }, unico: true },
    ]);

    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";
    store.clavesTexto = '{"email": 1}';
    store.nombreTexto = "";
    store.unico = true;

    const resultado = await store.crearIndice();

    expect(resultado.success).toBe(true);
    expect(crearIndiceRemoto).toHaveBeenCalledWith({
      uri: "mongodb://localhost:27017",
      baseDatos: "gdinamy_test",
      coleccion: "usuarios",
      claves: { email: 1 },
      unico: true,
      nombre: null,
    });
    expect(listarIndices).toHaveBeenCalledTimes(1);
    expect(store.indices).toHaveLength(2);
    expect(store.isError).toBe(false);
  });
});

describe("useIndicesStore - eliminarIndice", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("elimina el índice y recarga la lista", async () => {
    eliminarIndiceRemoto.mockResolvedValue(undefined);
    listarIndices.mockResolvedValue([{ nombre: "_id_", claves: { _id: 1 }, unico: false }]);

    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";

    const resultado = await store.eliminarIndice("email_1");

    expect(resultado.success).toBe(true);
    expect(eliminarIndiceRemoto).toHaveBeenCalledWith({
      uri: "mongodb://localhost:27017",
      baseDatos: "gdinamy_test",
      coleccion: "usuarios",
      nombre: "email_1",
    });
    expect(listarIndices).toHaveBeenCalledTimes(1);
    expect(store.isError).toBe(false);
  });

  it("propaga el error cuando el backend rechaza el borrado", async () => {
    eliminarIndiceRemoto.mockRejectedValue(new Error("No se puede eliminar el índice _id_"));

    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";

    const resultado = await store.eliminarIndice("_id_");

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("No se puede eliminar el índice _id_");
    expect(listarIndices).not.toHaveBeenCalled();
  });
});

describe("useIndicesStore - reiniciarParaNuevaColeccion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("resetea indices y el formulario de creación sin tocar el contexto compartido", () => {
    const store = useIndicesStore();
    const contexto = useContextoConexionStore();
    contexto.uri = "mongodb://localhost:27017";
    contexto.baseDatos = "gdinamy_test";
    contexto.coleccion = "usuarios";

    store.indices = [{ nombre: "_id_", claves: { _id: 1 }, unico: false }];
    store.clavesTexto = '{"email": 1}';
    store.nombreTexto = "email_1";
    store.unico = true;

    store.reiniciarParaNuevaColeccion();

    expect(store.indices).toEqual([]);
    expect(store.clavesTexto).toBe("");
    expect(store.nombreTexto).toBe("");
    expect(store.unico).toBe(false);

    // El contexto compartido no vive en este store: no debe verse afectado.
    expect(contexto.uri).toBe("mongodb://localhost:27017");
    expect(contexto.baseDatos).toBe("gdinamy_test");
    expect(contexto.coleccion).toBe("usuarios");
  });
});
