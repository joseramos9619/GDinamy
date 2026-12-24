// Genera licencias/dependencias.txt con las licencias de los paquetes de Rust y
// npm que se incluyen en la app. Ejecutar tras cambiar dependencias:
//   npm ci && node scripts/generar-licencias.js
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLATAFORMAS = ["x86_64-unknown-linux-gnu", "x86_64-pc-windows-msvc"];
const ES_LICENCIA = /^(licen[cs]e|copying|copyright|notice|unlicense)/i;

const cargo = (...args) =>
  execFileSync("cargo", args, {
    cwd: join(raiz, "src-tauri"),
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });

const leerTextos = (carpeta) =>
  readdirSync(carpeta, { withFileTypes: true })
    .filter((archivo) => archivo.isFile() && ES_LICENCIA.test(archivo.name))
    .map((archivo) => readFileSync(join(carpeta, archivo.name), "utf8").replace(/\r\n/g, "\n").trim());

const paquetesRust = () => {
  // Solo dependencias normales: las de compilación y pruebas no se distribuyen.
  const usados = new Set(
    PLATAFORMAS.flatMap((plataforma) =>
      cargo("tree", "--locked", "-e", "normal", "--target", plataforma, "--prefix", "none", "--format", "{p}")
        .split("\n")
        .map((linea) => linea.match(/^(\S+) v(\S+)/))
        .filter(Boolean)
        .map(([, nombre, version]) => `${nombre}@${version}`),
    ),
  );
  return JSON.parse(cargo("metadata", "--locked", "--format-version", "1"))
    .packages.filter((p) => p.source && usados.has(`${p.name}@${p.version}`))
    .map((p) => ({
      nombre: `${p.name} ${p.version}`,
      licencia: p.license || (p.license_file ? "ver texto" : null),
      url: p.repository || `https://crates.io/crates/${p.name}`,
      textos: leerTextos(dirname(p.manifest_path)),
    }));
};

const paquetesNpm = () => {
  const leer = (carpeta) => JSON.parse(readFileSync(join(carpeta, "package.json"), "utf8"));
  const vistos = new Map();
  const buscar = (nombre, desde) => {
    for (let carpeta = desde; ; carpeta = dirname(carpeta)) {
      const candidata = join(carpeta, "node_modules", nombre);
      if (existsSync(join(candidata, "package.json"))) return candidata;
      if (carpeta === raiz) throw new Error(`Falta ${nombre}: ejecuta npm ci`);
    }
  };
  const recorrer = (carpeta) => {
    for (const nombre of Object.keys(leer(carpeta).dependencies ?? {})) {
      const destino = buscar(nombre, carpeta);
      if (vistos.has(destino)) continue;
      const p = leer(destino);
      vistos.set(destino, {
        nombre: `${p.name} ${p.version}`,
        licencia: p.license,
        url: `https://www.npmjs.com/package/${p.name}`,
        textos: leerTextos(destino),
      });
      recorrer(destino);
    }
  };
  recorrer(raiz);
  return [...vistos.values()];
};

const paquetes = [...paquetesRust(), ...paquetesNpm()].sort((a, b) =>
  a.nombre < b.nombre ? -1 : Number(a.nombre > b.nombre),
);

const sinLicencia = paquetes.filter((p) => !p.licencia);
if (sinLicencia.length) {
  throw new Error(`Sin licencia identificada: ${sinLicencia.map((p) => p.nombre).join(", ")}`);
}

const porTexto = new Map();
for (const p of paquetes) {
  for (const texto of new Set(p.textos)) {
    porTexto.set(texto, [...(porTexto.get(texto) ?? []), p.nombre]);
  }
}

const separador = "=".repeat(78);
const salida = [
  "Licencias de los paquetes de Rust y npm incluidos en GDinamy.",
  "Archivo generado con scripts/generar-licencias.js; no editar a mano.",
  "El código fuente de cada paquete está disponible en su dirección.",
  "",
  separador,
  "PAQUETES",
  separador,
  "",
  ...paquetes.map((p) => `${p.nombre} | ${p.licencia} | ${p.url}`),
  "",
  separador,
  "TEXTOS",
  separador,
  ...[...porTexto].flatMap(([texto, nombres]) => ["", `Se aplica a: ${nombres.join(", ")}`, "", texto, "", "-".repeat(78)]),
  "",
].join("\n");

writeFileSync(join(raiz, "licencias", "dependencias.txt"), salida);
const sinTexto = paquetes.filter((p) => !p.textos.length);
process.stdout.write(
  `${paquetes.length} paquetes, ${porTexto.size} textos. Sin texto propio (${sinTexto.length}): ${sinTexto
    .map((p) => `${p.nombre} [${p.licencia}]`)
    .join(", ")}\n`,
);
