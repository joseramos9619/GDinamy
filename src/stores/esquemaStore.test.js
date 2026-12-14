import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/esquemaService", () => ({
  inferirEsquema: vi.fn(),
}));

import { inferirEsquema } from "@/services/mongo/esquemaService";

import { useEsquemaStore } from "@/stores/esquemaStore";

const prepararStore = () => {
  const store = useEsquemaStore();
  store.uri = "mongodb://localhost:27017";
  store.baseDatos = "gdinamy_test";
  store.coleccion = "usuarios";
  return store;
};

describe("useEsquemaStore - analizar", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("un análisis exitoso actualiza campos y documentosMuestreados", async () => {
    const campos = [
      {
        nombre: "nombre",
        tipos: [{ tipo: "String", conteo: 100 }],
        presentes: 100,
        nulos: 0,
      },
    ];
    inferirEsquema.mockResolvedValue({ campos, documentosMuestreados: 100 });

    const store = prepararStore();
    const resultado = await store.analizar();

    expect(resultado.success).toBe(true);
    expect(store.campos).toEqual(campos);
    expect(store.documentosMuestreados).toBe(100);
    expect(store.isError).toBe(false);
    expect(inferirEsquema).toHaveBeenCalledWith({
      uri: "mongodb://localhost:27017",
      baseDatos: "gdinamy_test",
      coleccion: "usuarios",
      tamanoMuestra: 100,
    });
  });

  it("un error en el análisis se propaga y queda reflejado en errorMensaje", async () => {
    inferirEsquema.mockRejectedValue(new Error("No se pudo inferir el esquema"));

    const store = prepararStore();
    const resultado = await store.analizar();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("No se pudo inferir el esquema");
  });
});

describe("useEsquemaStore - seleccionarColeccion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("dispara automáticamente el análisis de la colección seleccionada", async () => {
    const campos = [
      {
        nombre: "email",
        tipos: [{ tipo: "String", conteo: 50 }],
        presentes: 50,
        nulos: 2,
      },
    ];
    inferirEsquema.mockResolvedValue({ campos, documentosMuestreados: 50 });

    const store = useEsquemaStore();
    store.uri = "mongodb://localhost:27017";
    store.baseDatos = "gdinamy_test";

    const resultado = await store.seleccionarColeccion("usuarios");

    expect(store.coleccion).toBe("usuarios");
    expect(resultado.success).toBe(true);
    expect(inferirEsquema).toHaveBeenCalledWith({
      uri: "mongodb://localhost:27017",
      baseDatos: "gdinamy_test",
      coleccion: "usuarios",
      tamanoMuestra: 100,
    });
    expect(store.campos).toEqual(campos);
    expect(store.documentosMuestreados).toBe(50);
  });
});
