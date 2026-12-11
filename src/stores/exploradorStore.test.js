import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/documentosService", () => ({
  actualizarDocumento: vi.fn(),
  buscarDocumentos: vi.fn(),
  eliminarDocumentoRemoto: vi.fn(),
  insertarDocumento: vi.fn(),
}));

vi.mock("@/services/mongo/conexionService", () => ({
  obtenerBasesDatos: vi.fn(),
  obtenerColecciones: vi.fn(),
}));

import {
  actualizarDocumento,
  buscarDocumentos,
  eliminarDocumentoRemoto,
  insertarDocumento,
} from "@/services/mongo/documentosService";

import { useExploradorStore } from "@/stores/exploradorStore";

const prepararStore = () => {
  const store = useExploradorStore();
  store.uri = "mongodb://localhost:27017";
  store.baseDatos = "gdinamy_test";
  store.coleccion = "usuarios";
  return store;
};

describe("useExploradorStore - buscar", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("una búsqueda exitosa actualiza documentos y total", async () => {
    buscarDocumentos.mockResolvedValue({
      documentos: [{ _id: { $oid: "1" }, nombre: "a" }],
      total: 1,
    });

    const store = prepararStore();
    const resultado = await store.buscar();

    expect(resultado.success).toBe(true);
    expect(store.documentos).toEqual([{ _id: { $oid: "1" }, nombre: "a" }]);
    expect(store.total).toBe(1);
    expect(store.isError).toBe(false);
    expect(buscarDocumentos).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: "mongodb://localhost:27017",
        baseDatos: "gdinamy_test",
        coleccion: "usuarios",
        filtro: undefined,
        pagina: 0,
        tamanoPagina: 25,
      }),
    );
  });

  it("no llama al servicio si el filtro no es un JSON válido", async () => {
    const store = prepararStore();
    store.filtroTexto = "{invalido}";

    const resultado = await store.buscar();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(buscarDocumentos).not.toHaveBeenCalled();
  });
});

describe("useExploradorStore - guardarDocumentoEditando", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    buscarDocumentos.mockResolvedValue({ documentos: [], total: 0 });
  });

  it("guarda un documento nuevo llamando a insertarDocumento y no a actualizarDocumento", async () => {
    insertarDocumento.mockResolvedValue({ _id: { $oid: "1" }, nombre: "nuevo" });

    const store = prepararStore();
    store.abrirDocumentoNuevo();
    store.documentoEditando = '{"nombre": "nuevo"}';

    const resultado = await store.guardarDocumentoEditando();

    expect(resultado.success).toBe(true);
    expect(insertarDocumento).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: "mongodb://localhost:27017",
        baseDatos: "gdinamy_test",
        coleccion: "usuarios",
        documento: { nombre: "nuevo" },
      }),
    );
    expect(actualizarDocumento).not.toHaveBeenCalled();
    expect(buscarDocumentos).toHaveBeenCalledTimes(1);
  });

  it("guarda un documento existente llamando a actualizarDocumento y no a insertarDocumento", async () => {
    actualizarDocumento.mockResolvedValue(undefined);

    const store = prepararStore();
    const original = { _id: { $oid: "1" }, nombre: "viejo" };
    store.abrirDocumentoExistente(original);
    store.documentoEditando = '{"nombre": "editado"}';

    const resultado = await store.guardarDocumentoEditando();

    expect(resultado.success).toBe(true);
    expect(actualizarDocumento).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: "mongodb://localhost:27017",
        baseDatos: "gdinamy_test",
        coleccion: "usuarios",
        id: { $oid: "1" },
        documento: { nombre: "editado" },
      }),
    );
    expect(insertarDocumento).not.toHaveBeenCalled();
    expect(buscarDocumentos).toHaveBeenCalledTimes(1);
  });

  it("no llama a ningún servicio si el documento editado no es un JSON válido", async () => {
    const store = prepararStore();
    store.abrirDocumentoNuevo();
    store.documentoEditando = "{invalido}";

    const resultado = await store.guardarDocumentoEditando();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(insertarDocumento).not.toHaveBeenCalled();
    expect(actualizarDocumento).not.toHaveBeenCalled();
  });
});

describe("useExploradorStore - eliminarDocumento", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    buscarDocumentos.mockResolvedValue({ documentos: [], total: 0 });
  });

  it("elimina el documento y recarga la búsqueda", async () => {
    eliminarDocumentoRemoto.mockResolvedValue(undefined);

    const store = prepararStore();
    const doc = { _id: { $oid: "1" }, nombre: "a" };

    const resultado = await store.eliminarDocumento(doc);

    expect(resultado.success).toBe(true);
    expect(eliminarDocumentoRemoto).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: "mongodb://localhost:27017",
        baseDatos: "gdinamy_test",
        coleccion: "usuarios",
        id: { $oid: "1" },
      }),
    );
    expect(buscarDocumentos).toHaveBeenCalledTimes(1);
  });
});
