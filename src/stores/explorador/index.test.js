import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/documentosService", () => ({
  actualizarDocumento: vi.fn(),
  buscarDocumentos: vi.fn(),
  eliminarDocumento: vi.fn(),
  insertarDocumento: vi.fn(),
}));

vi.mock("@/services/mongo/conexionService", () => ({
  obtenerBasesDatos: vi.fn(),
  obtenerColecciones: vi.fn(),
}));

import {
  actualizarDocumento,
  buscarDocumentos,
  eliminarDocumento,
  insertarDocumento,
} from "@/services/mongo/documentosService";

import { useExploradorStore } from "@/stores/explorador";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

const prepararStore = () => {
  const store = useExploradorStore();
  const contexto = useContextoConexionStore();
  contexto.uri = "mongodb://localhost:27017";
  contexto.baseDatos = "gdinamy_test";
  contexto.coleccion = "usuarios";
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
        proyeccion: undefined,
        ordenCampo: null,
        ordenAscendente: true,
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

describe("useExploradorStore - cambiarProyeccion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    buscarDocumentos.mockResolvedValue({ documentos: [], total: 0 });
  });

  it("actualiza proyeccionTexto, resetea la página y busca con el array de campos", async () => {
    const store = prepararStore();
    store.pagina = 3;

    const resultado = await store.cambiarProyeccion("nombre, email");

    expect(resultado.success).toBe(true);
    expect(store.proyeccionTexto).toBe("nombre, email");
    expect(store.pagina).toBe(0);
    expect(buscarDocumentos).toHaveBeenCalledWith(
      expect.objectContaining({
        proyeccion: ["nombre", "email"],
        pagina: 0,
      }),
    );
  });

  it("manda proyeccion undefined cuando el texto queda vacío tras parsear", async () => {
    const store = prepararStore();

    await store.cambiarProyeccion("  ,  ,  ");

    expect(buscarDocumentos).toHaveBeenCalledWith(
      expect.objectContaining({
        proyeccion: undefined,
      }),
    );
  });
});

describe("useExploradorStore - cambiarOrden", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    buscarDocumentos.mockResolvedValue({ documentos: [], total: 0 });
  });

  it("actualiza ordenCampo/ordenAscendente, resetea la página y busca con esos valores", async () => {
    const store = prepararStore();
    store.pagina = 2;

    const resultado = await store.cambiarOrden("nombre", false);

    expect(resultado.success).toBe(true);
    expect(store.ordenCampo).toBe("nombre");
    expect(store.ordenAscendente).toBe(false);
    expect(store.pagina).toBe(0);
    expect(buscarDocumentos).toHaveBeenCalledWith(
      expect.objectContaining({
        ordenCampo: "nombre",
        ordenAscendente: false,
        pagina: 0,
      }),
    );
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

    const resultado = await store.guardarDocumentoEditando('{"nombre": "nuevo"}');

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

    const resultado = await store.guardarDocumentoEditando('{"nombre": "editado"}');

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

    const resultado = await store.guardarDocumentoEditando("{invalido}");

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
    eliminarDocumento.mockResolvedValue(undefined);

    const store = prepararStore();
    const doc = { _id: { $oid: "1" }, nombre: "a" };

    const resultado = await store.eliminarDocumento(doc);

    expect(resultado.success).toBe(true);
    expect(eliminarDocumento).toHaveBeenCalledWith(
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

describe("useExploradorStore - reiniciarParaNuevaColeccion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("resetea el formulario de búsqueda/edición sin tocar el contexto compartido", () => {
    const store = prepararStore();
    const contexto = useContextoConexionStore();

    store.filtroTexto = '{"activo": true}';
    store.proyeccionTexto = "nombre, email";
    store.ordenCampo = "nombre";
    store.ordenAscendente = false;
    store.pagina = 3;
    store.tamanoPagina = 50;
    store.documentos = [{ _id: { $oid: "1" } }];
    store.total = 10;
    store.documentoEditando = "{}";
    store.documentoOriginal = { _id: { $oid: "1" } };
    store.esDocumentoNuevo = true;

    store.reiniciarParaNuevaColeccion();

    expect(store.filtroTexto).toBe("");
    expect(store.proyeccionTexto).toBe("");
    expect(store.ordenCampo).toBe("");
    expect(store.ordenAscendente).toBe(true);
    expect(store.pagina).toBe(0);
    expect(store.tamanoPagina).toBe(25);
    expect(store.documentos).toEqual([]);
    expect(store.total).toBe(0);
    expect(store.documentoEditando).toBeNull();
    expect(store.documentoOriginal).toBeNull();
    expect(store.esDocumentoNuevo).toBe(false);

    // El contexto compartido no vive en este store: no debe verse afectado.
    expect(contexto.uri).toBe("mongodb://localhost:27017");
    expect(contexto.baseDatos).toBe("gdinamy_test");
    expect(contexto.coleccion).toBe("usuarios");
  });
});
