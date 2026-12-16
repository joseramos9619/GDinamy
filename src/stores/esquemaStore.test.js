import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/esquemaService", () => ({
  inferirEsquema: vi.fn(),
}));

import { inferirEsquema } from "@/services/mongo/esquemaService";

import { useEsquemaStore } from "@/stores/esquemaStore";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

const prepararStore = () => {
  const store = useEsquemaStore();
  const contexto = useContextoConexionStore();
  contexto.uri = "mongodb://localhost:27017";
  contexto.baseDatos = "gdinamy_test";
  contexto.coleccion = "usuarios";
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

describe("useEsquemaStore - reiniciarParaNuevaColeccion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("resetea campos/documentosMuestreados pero preserva tamanoMuestra y el contexto compartido", () => {
    const store = prepararStore();
    const contexto = useContextoConexionStore();

    store.tamanoMuestra = 500;
    store.campos = [{ nombre: "email", tipos: [], presentes: 10, nulos: 0 }];
    store.documentosMuestreados = 10;

    store.reiniciarParaNuevaColeccion();

    expect(store.campos).toEqual([]);
    expect(store.documentosMuestreados).toBe(0);
    expect(store.tamanoMuestra).toBe(500);

    // El contexto compartido no vive en este store: no debe verse afectado.
    expect(contexto.uri).toBe("mongodb://localhost:27017");
    expect(contexto.baseDatos).toBe("gdinamy_test");
    expect(contexto.coleccion).toBe("usuarios");
  });
});
