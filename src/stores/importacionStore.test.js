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

vi.mock("@/services/mongo/importacionService", () => ({
  ejecutarImportacion: vi.fn(),
}));

import { agregarEntrada } from "@/services/almacenamiento/historialService";
import { ejecutarImportacion } from "@/services/mongo/importacionService";

import { useImportacionStore } from "@/stores/importacionStore";

describe("useImportacionStore - iniciarImportacion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("registra un resultado exitoso y lo guarda en el historial", async () => {
    ejecutarImportacion.mockResolvedValue(undefined);

    const store = useImportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.json";
    store.formato = "json";

    const resultado = await store.iniciarImportacion();

    expect(resultado.success).toBe(true);
    expect(store.ultimoResultado.success).toBe(true);
    expect(store.isError).toBe(false);
    expect(store.ejecutando).toBe(false);

    expect(ejecutarImportacion).toHaveBeenCalledTimes(1);
    expect(ejecutarImportacion).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: "mongodb://localhost:27017",
        baseDatos: "gdinamy_test",
        coleccion: "usuarios",
        archivo: "/tmp/datos/usuarios.json",
        formato: "json",
      }),
    );
    expect(agregarEntrada).toHaveBeenCalledTimes(1);
    expect(agregarEntrada).toHaveBeenCalledWith(
      expect.objectContaining({
        operacion: "importacion",
        estado: "exito",
        error: null,
      }),
    );
  });

  it("registra un resultado con error cuando el servicio de importación falla", async () => {
    ejecutarImportacion.mockRejectedValue(new Error("Archivo de origen no encontrado"));

    const store = useImportacionStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.json";
    store.formato = "json";

    const resultado = await store.iniciarImportacion();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("Archivo de origen no encontrado");
    expect(store.ejecutando).toBe(false);

    expect(agregarEntrada).toHaveBeenCalledTimes(1);
    expect(agregarEntrada).toHaveBeenCalledWith(
      expect.objectContaining({
        operacion: "importacion",
        estado: "error",
        error: "Archivo de origen no encontrado",
      }),
    );
  });
});

describe("useImportacionStore - puedeIniciar", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("es false mientras falten campos obligatorios y true cuando están completos", () => {
    const store = useImportacionStore();
    expect(store.puedeIniciar).toBe(false);

    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";
    store.coleccion = "usuarios";
    store.archivo = "/tmp/datos/usuarios.json";

    expect(store.puedeIniciar).toBe(true);
  });
});
