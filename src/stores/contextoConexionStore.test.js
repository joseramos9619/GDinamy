import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/mongo/conexionService", () => ({
  obtenerBasesDatos: vi.fn(),
  obtenerColecciones: vi.fn(),
}));

vi.mock("@/services/almacenamiento/contextoService", () => ({
  guardarContexto: vi.fn(),
  obtenerContextoGuardado: vi.fn(),
}));

import { obtenerBasesDatos, obtenerColecciones } from "@/services/mongo/conexionService";
import { guardarContexto, obtenerContextoGuardado } from "@/services/almacenamiento/contextoService";

import { useConexionesStore } from "@/stores/conexionesStore";
import { useContextoConexionStore } from "@/stores/contextoConexionStore";

const perfil = { id: "conexion-1", nombre: "Local", uri: "mongodb://localhost:27017" };

describe("useContextoConexionStore - seleccionarConexion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    guardarContexto.mockResolvedValue(undefined);
  });

  it("resetea el estado, fija conexionId/uri y persiste el nuevo contexto", () => {
    const store = useContextoConexionStore();
    store.baseDatos = "viejo";
    store.coleccion = "vieja";
    store.basesDatos = [{ nombre: "viejo" }];
    store.colecciones = ["vieja"];

    store.seleccionarConexion(perfil);

    expect(store.conexionId).toBe("conexion-1");
    expect(store.uri).toBe("mongodb://localhost:27017");
    expect(store.baseDatos).toBeNull();
    expect(store.coleccion).toBeNull();
    expect(store.basesDatos).toEqual([]);
    expect(store.colecciones).toEqual([]);
    expect(guardarContexto).toHaveBeenCalledWith({
      conexionId: "conexion-1",
      baseDatos: null,
      coleccion: null,
    });
  });
});

describe("useContextoConexionStore - cargarBasesDatos", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it("carga las bases de datos cuando el servicio responde con éxito", async () => {
    const basesDatos = [{ nombre: "gdinamy" }, { nombre: "otra" }];
    obtenerBasesDatos.mockResolvedValue(basesDatos);

    const store = useContextoConexionStore();
    store.uri = "mongodb://localhost:27017";

    const resultado = await store.cargarBasesDatos();

    expect(resultado.success).toBe(true);
    expect(store.basesDatos).toEqual(basesDatos);
    expect(store.isError).toBe(false);
  });

  it("marca isError cuando el servicio rechaza", async () => {
    obtenerBasesDatos.mockRejectedValue(new Error("No se pudo conectar"));

    const store = useContextoConexionStore();
    store.uri = "mongodb://localhost:27017";

    const resultado = await store.cargarBasesDatos();

    expect(resultado.success).toBe(false);
    expect(store.isError).toBe(true);
    expect(store.errorMensaje).toBe("No se pudo conectar");
  });
});

describe("useContextoConexionStore - seleccionarBaseDatos", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    guardarContexto.mockResolvedValue(undefined);
  });

  it("fija baseDatos, limpia coleccion, persiste y carga colecciones", async () => {
    const colecciones = ["usuarios", "ordenes"];
    obtenerColecciones.mockResolvedValue(colecciones);

    const store = useContextoConexionStore();
    store.conexionId = "conexion-1";
    store.uri = "mongodb://localhost:27017";
    store.coleccion = "vieja";

    const resultado = await store.seleccionarBaseDatos("gdinamy");

    expect(store.baseDatos).toBe("gdinamy");
    expect(store.coleccion).toBeNull();
    expect(guardarContexto).toHaveBeenCalledWith({
      conexionId: "conexion-1",
      baseDatos: "gdinamy",
      coleccion: null,
    });
    expect(obtenerColecciones).toHaveBeenCalledWith("mongodb://localhost:27017", "gdinamy");
    expect(resultado.success).toBe(true);
    expect(store.colecciones).toEqual(colecciones);
  });
});

describe("useContextoConexionStore - seleccionarColeccion", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    guardarContexto.mockResolvedValue(undefined);
  });

  it("fija coleccion, persiste y no dispara ningún fetch de datos", () => {
    const store = useContextoConexionStore();
    store.conexionId = "conexion-1";
    store.baseDatos = "gdinamy";

    store.seleccionarColeccion("usuarios");

    expect(store.coleccion).toBe("usuarios");
    expect(guardarContexto).toHaveBeenCalledWith({
      conexionId: "conexion-1",
      baseDatos: "gdinamy",
      coleccion: "usuarios",
    });
    expect(obtenerBasesDatos).not.toHaveBeenCalled();
    expect(obtenerColecciones).not.toHaveBeenCalled();
  });
});

describe("useContextoConexionStore - restaurarContexto", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    guardarContexto.mockResolvedValue(undefined);
  });

  it("no restaura nada si no hay contexto guardado", async () => {
    obtenerContextoGuardado.mockResolvedValue(null);

    const store = useContextoConexionStore();
    const spySeleccionarConexion = vi.spyOn(store, "seleccionarConexion");

    await expect(store.restaurarContexto()).resolves.toBeUndefined();

    expect(spySeleccionarConexion).not.toHaveBeenCalled();
    expect(obtenerBasesDatos).not.toHaveBeenCalled();
    expect(store.conexionId).toBeNull();
  });

  it("no restaura nada si la conexión guardada ya no existe entre los perfiles", async () => {
    obtenerContextoGuardado.mockResolvedValue({
      conexionId: "conexion-inexistente",
      baseDatos: "gdinamy",
      coleccion: "usuarios",
    });

    const conexionesStore = useConexionesStore();
    conexionesStore.perfiles = [perfil];
    vi.spyOn(conexionesStore, "cargarPerfiles").mockResolvedValue({ success: true, data: [perfil] });

    const store = useContextoConexionStore();

    await expect(store.restaurarContexto()).resolves.toBeUndefined();

    expect(store.conexionId).toBeNull();
    expect(obtenerBasesDatos).not.toHaveBeenCalled();
  });

  it("no lanza si cargarBasesDatos rechaza, y deja conexión/uri seteados", async () => {
    obtenerContextoGuardado.mockResolvedValue({
      conexionId: "conexion-1",
      baseDatos: null,
      coleccion: null,
    });

    const conexionesStore = useConexionesStore();
    conexionesStore.perfiles = [perfil];
    vi.spyOn(conexionesStore, "cargarPerfiles").mockResolvedValue({ success: true, data: [perfil] });

    obtenerBasesDatos.mockRejectedValue(new Error("Sin conexión al servidor"));

    const store = useContextoConexionStore();

    await expect(store.restaurarContexto()).resolves.toBeUndefined();

    expect(store.conexionId).toBe("conexion-1");
    expect(store.uri).toBe("mongodb://localhost:27017");
    expect(store.basesDatos).toEqual([]);
  });

  it("camino feliz: restaura conexión, base de datos y colección guardadas", async () => {
    obtenerContextoGuardado.mockResolvedValue({
      conexionId: "conexion-1",
      baseDatos: "gdinamy",
      coleccion: "usuarios",
    });

    const conexionesStore = useConexionesStore();
    conexionesStore.perfiles = [perfil];
    vi.spyOn(conexionesStore, "cargarPerfiles").mockResolvedValue({ success: true, data: [perfil] });

    obtenerBasesDatos.mockResolvedValue([{ nombre: "gdinamy" }]);
    obtenerColecciones.mockResolvedValue(["usuarios", "ordenes"]);

    const store = useContextoConexionStore();

    await store.restaurarContexto();

    expect(store.conexionId).toBe("conexion-1");
    expect(store.uri).toBe("mongodb://localhost:27017");
    expect(store.baseDatos).toBe("gdinamy");
    expect(store.coleccion).toBe("usuarios");
  });
});
