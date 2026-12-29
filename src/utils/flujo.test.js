import { describe, expect, it } from "vitest";

import { estadoFlujo, nombreDeRuta } from "./flujo";

describe("estadoFlujo", () => {
  it("distingue si faltan datos o ya se puede empezar", () => {
    expect(estadoFlujo({ ejecutando: false, ultimoResultado: null, completo: false })).toBe("pendiente");
    expect(estadoFlujo({ ejecutando: false, ultimoResultado: null, completo: true })).toBe("listo");
  });

  it("da prioridad a la ejecución en curso sobre el resultado anterior", () => {
    expect(
      estadoFlujo({ ejecutando: true, ultimoResultado: { success: false }, completo: true }),
    ).toBe("activo");
  });

  it("refleja el resultado de la última ejecución", () => {
    expect(estadoFlujo({ ejecutando: false, ultimoResultado: { success: true }, completo: true })).toBe("exito");
    expect(estadoFlujo({ ejecutando: false, ultimoResultado: { success: false }, completo: true })).toBe("error");
  });
});

describe("nombreDeRuta", () => {
  it("devuelve el último tramo en Linux y en Windows", () => {
    expect(nombreDeRuta("/home/ana/respaldos/")).toBe("respaldos");
    expect(nombreDeRuta("C:\\datos\\ventas.json")).toBe("ventas.json");
  });

  it("devuelve vacío si no hay ruta", () => {
    expect(nombreDeRuta("")).toBe("");
    expect(nombreDeRuta(null)).toBe("");
  });
});
