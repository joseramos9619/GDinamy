const OCULTO = "••••••";

const ESQUEMA = /^\s*mongodb(\+srv)?:\/\//i;

// Opciones de la URI que también llevan secretos.
const OPCIONES_SECRETAS = /([?&][^=&]*password=)[^&]*/gi;
const TOKEN_AWS = /(AWS_SESSION_TOKEN(?::|%3A))[^,&]*/gi;

const ocultarOpciones = (texto) =>
  texto.replace(OPCIONES_SECRETAS, `$1${OCULTO}`).replace(TOKEN_AWS, `$1${OCULTO}`);

/**
 * Devuelve la URI lista para mostrarse, con la contraseña oculta. No sirve para
 * conectar. Si la URI está mal escrita y no queda claro dónde termina la
 * contraseña, prefiere ocultar de más.
 */
export const ocultarContrasena = (uri) => {
  const texto = uri ?? "";
  const esquema = texto.match(ESQUEMA)?.[0] ?? "";
  const resto = texto.slice(esquema.length);

  // Se busca la última arroba: una contraseña sin codificar puede contener otras.
  const arroba = resto.lastIndexOf("@");
  if (arroba !== -1) {
    const dosPuntos = resto.slice(0, arroba).indexOf(":");
    if (dosPuntos === -1) return esquema + ocultarOpciones(resto);
    return `${esquema}${resto.slice(0, dosPuntos)}:${OCULTO}${ocultarOpciones(resto.slice(arroba))}`;
  }

  // Sin arroba, lo que siga a los dos puntos debe ser un puerto. Si no lo es,
  // puede ser una contraseña a la que le falta el servidor.
  const servidores = resto.split(/[/?#]/)[0].replace(/\[[^\]]*\]/g, (ip) => "x".repeat(ip.length));
  const noEsPuerto = servidores.match(/:(?!\d{1,5}(?:,|$))/);
  if (noEsPuerto && servidores.length > noEsPuerto.index + 1) {
    return `${esquema}${resto.slice(0, noEsPuerto.index)}:${OCULTO}`;
  }
  return esquema + ocultarOpciones(resto);
};

export const tieneContrasena = (uri) => ocultarContrasena(uri) !== (uri ?? "");
