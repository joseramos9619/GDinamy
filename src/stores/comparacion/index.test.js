import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/comparacionService", () => ({
  aplicarSincronizacion: vi.fn(),
  compararColecciones: vi.fn(),
}));

import {
  aplicarSincronizacion as aplicarSincronizacionRemoto,
  compararColecciones,
} from "@/services/mongo/comparacionService";

import { useComparacionStore } from "@/stores/comparacion";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

const configurarLados = (store, { igual = false } = {}) => {
  const contexto = useContextoConexionStore();
  contexto.uri = "mongodb://localhost:27017";
  contexto.baseDatos = "gdinamy_test";
  contexto.coleccion = "usuarios";

  store.uriDestino = igual ? contexto.uri : "mongodb://otro-host:27017";
  store.baseDatosDestino = igual ? contexto.baseDatos : "gdinamy_restaurada";
  store.coleccionDestino = igual ? contexto.coleccion : "usuarios";
};

describe("useComparacionStore - comparar", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("guarda el resultado completo y aplica los defaults de selección por tipo de diferencia", async () => {
    const respuesta = {
      soloEnOrigen: [{ _id: "a1", nombre: "Ana" }],
      soloEnDestino: [{ _id: "b1", nombre: "Beto" }],
      diferentes: [
        {
          id: "c1",
          origen: { _id: "c1", nombre: "Caro" },
          destino: { _id: "c1", nombre: "Carolina" },
        },
      ],
      identicos: 5,
      truncado: false,
    };
    compararColecciones.mockResolvedValue(respuesta);

    const store = useComparacionStore();
    const contexto = useContextoConexionStore();
    configurarLados(store);

    const resultado = await store.comparar();

    expect(resultado.success).toBe(true);
    expect(store.soloEnOrigen).toEqual(respuesta.soloEnOrigen);
    expect(store.soloEnDestino).toEqual(respuesta.soloEnDestino);
    expect(store.diferentes).toEqual(respuesta.diferentes);
    expect(store.identicos).toBe(5);
    expect(store.truncado).toBe(false);

    // Defaults no negociables: solo en origen marcado, el resto sin marcar.
    expect(store.seleccionSoloEnOrigen).toEqual([true]);
    expect(store.seleccionDiferentes).toEqual([false]);
    expect(store.seleccionSoloEnDestino).toEqual([false]);

    expect(compararColecciones).toHaveBeenCalledWith({
      uriOrigen: contexto.uri,
      baseDatosOrigen: contexto.baseDatos,
      coleccionOrigen: contexto.coleccion,
      uriDestino: store.uriDestino,
      baseDatosDestino: store.baseDatosDestino,
      coleccionDestino: store.coleccionDestino,
      limite: null,
    });
  });

  it("bloquea la comparación y nunca llama al servicio cuando origen y destino son idénticos", async () => {
    const store = useComparacionStore();
    configurarLados(store, { igual: true });

    const resultado = await store.comparar();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toMatch(/misma colección/);
    expect(compararColecciones).not.toHaveBeenCalled();
  });
});

describe("useComparacionStore - aplicarSincronizacion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("guarda tal cual un resultado mixto de éxitos y fallos, y deja el diff y la selección limpios", async () => {
    const resultadoBackend = [
      { id: "a1", exito: true, error: null },
      { id: "b1", exito: false, error: "Documento duplicado" },
    ];
    aplicarSincronizacionRemoto.mockResolvedValue(resultadoBackend);

    const store = useComparacionStore();
    configurarLados(store);
    store.soloEnOrigen = [{ _id: "a1", nombre: "Ana" }];
    store.seleccionSoloEnOrigen = [true];

    const resultado = await store.aplicarSincronizacion();

    expect(resultado.success).toBe(true);
    expect(resultado.data).toEqual(resultadoBackend);
    expect(store.resultadosAplicacion).toEqual(resultadoBackend);
    expect(aplicarSincronizacionRemoto).toHaveBeenCalledWith({
      uriDestino: store.uriDestino,
      baseDatosDestino: store.baseDatosDestino,
      coleccionDestino: store.coleccionDestino,
      operaciones: [{ id: "a1", accion: "insertar", documento: { _id: "a1", nombre: "Ana" } }],
    });

    // El diff ya no es confiable tras aplicar: se limpia junto con la
    // selección de checkboxes, para no poder reaplicar el mismo lote sobre
    // un destino que ya cambió.
    expect(store.soloEnOrigen).toEqual([]);
    expect(store.soloEnDestino).toEqual([]);
    expect(store.diferentes).toEqual([]);
    expect(store.identicos).toBe(0);
    expect(store.truncado).toBe(false);
    expect(store.seleccionSoloEnOrigen).toEqual([]);
    expect(store.seleccionDiferentes).toEqual([]);
    expect(store.seleccionSoloEnDestino).toEqual([]);
  });

  it("propaga el error cuando la invocación misma falla", async () => {
    aplicarSincronizacionRemoto.mockRejectedValue(new Error("Conexión perdida"));

    const store = useComparacionStore();
    configurarLados(store);

    const resultado = await store.aplicarSincronizacion();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("Conexión perdida");
  });
});

describe("useComparacionStore - puedeAplicar", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("es false cuando el resultado está truncado, incluso con operaciones marcadas", () => {
    const store = useComparacionStore();
    store.soloEnOrigen = [{ _id: "a1" }];
    store.seleccionSoloEnOrigen = [true];
    store.truncado = true;

    expect(store.puedeAplicar).toBe(false);
  });

  it("es true cuando hay al menos una operación marcada y el resultado no está truncado", () => {
    const store = useComparacionStore();
    store.soloEnOrigen = [{ _id: "a1" }];
    store.seleccionSoloEnOrigen = [true];
    store.truncado = false;

    expect(store.puedeAplicar).toBe(true);
  });

  it("es false cuando no hay ninguna operación marcada", () => {
    const store = useComparacionStore();
    store.soloEnOrigen = [{ _id: "a1" }];
    store.seleccionSoloEnOrigen = [false];
    store.truncado = false;

    expect(store.puedeAplicar).toBe(false);
  });
});
