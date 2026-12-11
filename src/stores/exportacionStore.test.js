import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/composables/useProgresoProceso", () => ({
  useProgresoProceso: vi.fn(() => ({
    suscribir: vi.fn(async () => {}),
    desuscribir: vi.fn(),
  })),
}));

vi.mock("@/services/almacenamiento/historialService", () => ({
  agregarEntrada: vi.fn(async () => []),
}));

vi.mock("@/services/mongo/exportacionService", () => ({
  ejecutarExportacion: vi.fn(),
}));

import { agregarEntrada } from "@/services/almacenamiento/historialService";
import { ejecutarExportacion } from "@/services/mongo/exportacionService";

import { useExportacionStore } from "@/stores/exportacionStore";

describe("useExportacionStore - iniciarExportacion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("registra un resultado exitoso y lo guarda en el historial", async () => {
    ejecutarExportacion.mockResolvedValue(undefined);

    const store = useExportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.json";
    store.formato = "json";

    const resultado = await store.iniciarExportacion();

    expect(resultado.success).toBe(true);
    expect(store.ultimoResultado.success).toBe(true);
    expect(store.isError).toBe(false);
    expect(store.ejecutando).toBe(false);

    expect(ejecutarExportacion).toHaveBeenCalledTimes(1);
    expect(ejecutarExportacion).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: "mongodb://localhost:27017",
        baseDatos: "gdinamy_test",
        coleccion: "usuarios",
        archivo: "/tmp/datos/usuarios.json",
        formato: "json",
        campos: null,
        consulta: null,
      }),
    );
    expect(agregarEntrada).toHaveBeenCalledTimes(1);
    expect(agregarEntrada).toHaveBeenCalledWith(
      expect.objectContaining({
        operacion: "exportacion",
        estado: "exito",
        error: null,
      }),
    );
  });

  it("registra un resultado con error cuando el servicio de exportación falla", async () => {
    ejecutarExportacion.mockRejectedValue(new Error("Fallo la conexión a Mongo"));

    const store = useExportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.json";
    store.formato = "json";

    const resultado = await store.iniciarExportacion();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("Fallo la conexión a Mongo");
    expect(store.ejecutando).toBe(false);

    expect(agregarEntrada).toHaveBeenCalledTimes(1);
    expect(agregarEntrada).toHaveBeenCalledWith(
      expect.objectContaining({
        operacion: "exportacion",
        estado: "error",
        error: "Fallo la conexión a Mongo",
      }),
    );
  });

  it("registra un resultado con error cuando el filtro de consulta no es un JSON válido", async () => {
    const store = useExportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.json";
    store.formato = "json";
    store.consultaTexto = "{invalido}";

    const resultado = await store.iniciarExportacion();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("El filtro de consulta no es un JSON válido");
    expect(store.ejecutando).toBe(false);

    expect(ejecutarExportacion).not.toHaveBeenCalled();
    expect(agregarEntrada).toHaveBeenCalledTimes(1);
    expect(agregarEntrada).toHaveBeenCalledWith(
      expect.objectContaining({
        operacion: "exportacion",
        estado: "error",
        error: "El filtro de consulta no es un JSON válido",
      }),
    );
  });

  it("envía los campos como arreglo cuando el formato es csv", async () => {
    ejecutarExportacion.mockResolvedValue(undefined);

    const store = useExportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.csv";
    store.formato = "csv";
    store.camposTexto = "nombre, email";

    await store.iniciarExportacion();

    expect(ejecutarExportacion).toHaveBeenCalledWith(
      expect.objectContaining({ campos: ["nombre", "email"] }),
    );
  });
});

describe("useExportacionStore - puedeIniciar", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("es false cuando el formato es csv y no hay campos indicados", () => {
    const store = useExportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.csv";
    store.formato = "csv";

    expect(store.puedeIniciar).toBe(false);

    store.camposTexto = "nombre, email";

    expect(store.puedeIniciar).toBe(true);
  });

  it("es false cuando el filtro de consulta no es un JSON válido", () => {
    const store = useExportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.json";
    store.formato = "json";
    store.consultaTexto = "{invalido}";

    expect(store.puedeIniciar).toBe(false);
  });
});
