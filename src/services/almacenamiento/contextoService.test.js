import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/plugin-store", () => ({ load: vi.fn() }));

import { load } from "@tauri-apps/plugin-store";

import { guardarContexto, obtenerContextoGuardado } from "@/services/almacenamiento/contextoService";

// El servicio cachea el store de plugin-store en una variable de módulo, por lo
// que `load` solo se invoca una vez: los mocks de `get`/`set` deben mantener la
// misma identidad entre tests en vez de recrearse en cada `beforeEach`.
const get = vi.fn();
const set = vi.fn();

describe("contextoService", () => {
  beforeEach(() => {
    get.mockReset();
    set.mockReset();
    load.mockResolvedValue({ get, set });
  });

  describe("obtenerContextoGuardado", () => {
    it("devuelve null si no hay nada guardado", async () => {
      get.mockResolvedValue(undefined);

      const resultado = await obtenerContextoGuardado();

      expect(resultado).toBeNull();
      expect(get).toHaveBeenCalledWith("contexto");
    });

    it("devuelve el objeto guardado si existe", async () => {
      const guardado = { conexionId: "abc", baseDatos: "gdinamy", coleccion: "usuarios" };
      get.mockResolvedValue(guardado);

      const resultado = await obtenerContextoGuardado();

      expect(resultado).toEqual(guardado);
    });
  });

  describe("guardarContexto", () => {
    it("persiste el contexto tal cual bajo la clave 'contexto'", async () => {
      await guardarContexto({ conexionId: "abc", baseDatos: "gdinamy", coleccion: "usuarios" });

      expect(set).toHaveBeenCalledWith("contexto", {
        conexionId: "abc",
        baseDatos: "gdinamy",
        coleccion: "usuarios",
      });
    });
  });
});
