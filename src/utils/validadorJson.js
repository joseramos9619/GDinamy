export const esJsonValido = (texto) => {
  if (!texto || !texto.trim()) return true;
  try {
    JSON.parse(texto);
    return true;
  } catch {
    return false;
  }
};

export const esObjetoJsonVacio = (texto) => {
  if (!texto || !texto.trim()) return false;
  let valor;
  try {
    valor = JSON.parse(texto);
  } catch {
    return false;
  }
  return (
    typeof valor === "object" && valor !== null && !Array.isArray(valor) && Object.keys(valor).length === 0
  );
};
