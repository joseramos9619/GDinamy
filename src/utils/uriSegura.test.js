import { describe, expect, it } from "vitest";

import { ocultarContrasena, tieneContrasena } from "./uriSegura";

describe("ocultarContrasena", () => {
  it.each([
    ["mongodb://ana:secreto@localhost:27017", "mongodb://ana:••••••@localhost:27017"],
    [
      "mongodb+srv://ana:secreto@grupo.ejemplo.net/tienda?retryWrites=true",
      "mongodb+srv://ana:••••••@grupo.ejemplo.net/tienda?retryWrites=true",
    ],
    [
      "mongodb://ana:secreto@uno:27017,dos:27018/?replicaSet=rs0",
      "mongodb://ana:••••••@uno:27017,dos:27018/?replicaSet=rs0",
    ],
    ["mongodb://ana:s%40cre%2Fto%3A@localhost", "mongodb://ana:••••••@localhost"],
  ])("oculta la contraseña y conserva el resto: %s", (uri, esperada) => {
    expect(ocultarContrasena(uri)).toBe(esperada);
  });

  it.each([
    "mongodb://localhost:27017",
    "mongodb://uno:27017,dos:27018/tienda?replicaSet=rs0",
    "mongodb://[::1]:27017/",
    "mongodb+srv://grupo.ejemplo.net/",
    "mongodb://ana@localhost:27017/?authSource=admin",
    "",
  ])("no cambia una URI sin contraseña: %s", (uri) => {
    expect(ocultarContrasena(uri)).toBe(uri);
    expect(tieneContrasena(uri)).toBe(false);
  });

  it.each([
    "mongodb://ana:secreto",
    "mongodb://ana:sec/secreto",
    "mongodb://ana:sec@secreto@localhost",
    "mongodb://ana:sec/secreto?x@localhost",
    "ana:secreto@localhost",
    "ana:/secreto@localhost",
    "mongodb:/ana:secreto@localhost",
    "mongo://ana:secreto@localhost",
    "  mongodb://ana:secreto@localhost",
    "mongodb://ana:12:secreto@localhost",
  ])("no deja ver la contraseña de una URI mal escrita: %s", (uri) => {
    expect(ocultarContrasena(uri)).not.toContain("secreto");
    expect(tieneContrasena(uri)).toBe(true);
  });

  it("oculta los secretos que van en las opciones", () => {
    const uri =
      "mongodb://uno/?tlsCertificateKeyFilePassword=secreto&tls=true&authMechanismProperties=AWS_SESSION_TOKEN:secreto";
    expect(ocultarContrasena(uri)).toBe(
      "mongodb://uno/?tlsCertificateKeyFilePassword=••••••&tls=true&authMechanismProperties=AWS_SESSION_TOKEN:••••••",
    );
  });

  it("acepta un valor ausente", () => {
    expect(ocultarContrasena(undefined)).toBe("");
    expect(tieneContrasena(null)).toBe(false);
  });
});
