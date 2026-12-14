use std::collections::HashMap;

use futures_util::stream::TryStreamExt;
use mongodb::bson::{doc, Document};
use mongodb::Collection;
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::commands::documentos::construir_filtro_por_id;
use crate::error::AppError;
use crate::mongo::client::get_or_create_client;
use crate::mongo::json::{documento_a_json, json_a_documento};
use crate::state::AppState;

/// Límite server-side (obligatorio, no confiamos en lo que mande el
/// frontend) de documentos traídos por lado al comparar dos colecciones.
const LIMITE_COMPARACION_MAXIMO: u32 = 2000;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosComparacion {
    pub uri_origen: String,
    pub base_datos_origen: String,
    pub coleccion_origen: String,
    pub uri_destino: String,
    pub base_datos_destino: String,
    pub coleccion_destino: String,
    pub limite: Option<u32>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultadoComparacion {
    pub solo_en_origen: Vec<serde_json::Value>,
    pub solo_en_destino: Vec<serde_json::Value>,
    pub diferentes: Vec<DocumentoDistinto>,
    pub identicos: u64,
    pub truncado: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentoDistinto {
    pub id: serde_json::Value,
    pub origen: serde_json::Value,
    pub destino: serde_json::Value,
}

/// Trae hasta `limite` documentos sin filtro de cada colección (origen y
/// destino pueden vivir en conexiones distintas — nunca asumimos la misma
/// URI) y calcula el diff completo entre ambas. v1 es solo diagnóstico: la
/// aplicación selectiva del diff ocurre en `aplicar_sincronizacion`.
#[tauri::command]
pub async fn comparar_colecciones(
    state: State<'_, AppState>,
    parametros: ParametrosComparacion,
) -> Result<ResultadoComparacion, AppError> {
    // Clamp obligatorio y server-side: nunca confiar en que el frontend
    // mande un límite razonable.
    let limite = parametros
        .limite
        .unwrap_or(LIMITE_COMPARACION_MAXIMO)
        .clamp(1, LIMITE_COMPARACION_MAXIMO) as i64;

    let cliente_origen = get_or_create_client(&state, &parametros.uri_origen).await?;
    let coleccion_origen = cliente_origen
        .database(&parametros.base_datos_origen)
        .collection::<Document>(&parametros.coleccion_origen);

    let cliente_destino = get_or_create_client(&state, &parametros.uri_destino).await?;
    let coleccion_destino = cliente_destino
        .database(&parametros.base_datos_destino)
        .collection::<Document>(&parametros.coleccion_destino);

    let documentos_origen: Vec<Document> = coleccion_origen
        .find(doc! {})
        .limit(limite)
        .await?
        .try_collect()
        .await?;
    let documentos_destino: Vec<Document> = coleccion_destino
        .find(doc! {})
        .limit(limite)
        .await?
        .try_collect()
        .await?;

    // Si cualquiera de los dos lados trajo exactamente `limite` documentos,
    // probablemente había más de los que se trajeron.
    let truncado =
        documentos_origen.len() as i64 == limite || documentos_destino.len() as i64 == limite;

    let origen = indexar_por_id(documentos_origen);
    let destino = indexar_por_id(documentos_destino);

    let (solo_en_origen, solo_en_destino, diferentes, identicos) =
        calcular_diferencias(origen, destino);

    Ok(ResultadoComparacion {
        solo_en_origen,
        solo_en_destino,
        diferentes,
        identicos,
        truncado,
    })
}

/// Convierte cada documento a JSON e indexa por la representación en texto
/// de su `_id`. No se usa `Bson`/`serde_json::Value` como clave de
/// `HashMap` directamente porque ninguno implementa `Eq` (llevan `f64`).
fn indexar_por_id(documentos: Vec<Document>) -> HashMap<String, serde_json::Value> {
    documentos
        .into_iter()
        .map(documento_a_json)
        .map(|json| (json["_id"].to_string(), json))
        .collect()
}

/// Helper puro (sin tocar Mongo) que arma el diff completo entre dos lados
/// ya indexados por `_id`. Separado del comando para poder testearlo sin
/// una base de datos real.
fn calcular_diferencias(
    origen: HashMap<String, serde_json::Value>,
    mut destino: HashMap<String, serde_json::Value>,
) -> (
    Vec<serde_json::Value>,
    Vec<serde_json::Value>,
    Vec<DocumentoDistinto>,
    u64,
) {
    let mut solo_en_origen = Vec::new();
    let mut diferentes = Vec::new();
    let mut identicos: u64 = 0;

    for (clave, doc_origen) in origen {
        match destino.remove(&clave) {
            Some(doc_destino) => {
                if doc_origen == doc_destino {
                    identicos += 1;
                } else {
                    diferentes.push(DocumentoDistinto {
                        id: doc_origen["_id"].clone(),
                        origen: doc_origen,
                        destino: doc_destino,
                    });
                }
            }
            None => solo_en_origen.push(doc_origen),
        }
    }

    // Lo que quedó en `destino` tras remover las claves compartidas con
    // origen es exactamente lo que solo existe del lado destino.
    let solo_en_destino: Vec<serde_json::Value> = destino.into_values().collect();

    (solo_en_origen, solo_en_destino, diferentes, identicos)
}

/// Límite máximo de operaciones de sincronización aceptadas en una sola
/// llamada a `aplicar_sincronizacion`. v1 es deliberadamente documento por
/// documento (nunca sincronización en bloque); este tope evita que se use
/// el comando para mover una colección entera de una sola vez.
const MAX_OPERACIONES_SINCRONIZACION: usize = 500;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosSincronizacion {
    pub uri_destino: String,
    pub base_datos_destino: String,
    pub coleccion_destino: String,
    pub operaciones: Vec<OperacionSincronizacion>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OperacionSincronizacion {
    pub id: serde_json::Value,
    pub accion: String,
    pub documento: Option<serde_json::Value>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultadoOperacion {
    pub id: serde_json::Value,
    pub exito: bool,
    pub error: Option<String>,
}

/// Aplica, documento por documento, una lista de operaciones de
/// sincronización decididas a partir de un diff previo. Nunca toca el lado
/// origen: ni se abre un cliente para `uriOrigen` en este comando. Una
/// operación individual fallida no aborta las demás — se captura su error y
/// se sigue, devolviendo un resultado por cada operación recibida en el
/// mismo orden.
#[tauri::command]
pub async fn aplicar_sincronizacion(
    state: State<'_, AppState>,
    parametros: ParametrosSincronizacion,
) -> Result<Vec<ResultadoOperacion>, AppError> {
    validar_cantidad_operaciones(parametros.operaciones.len())?;

    let client = get_or_create_client(&state, &parametros.uri_destino).await?;
    let coleccion = client
        .database(&parametros.base_datos_destino)
        .collection::<Document>(&parametros.coleccion_destino);

    let mut resultados = Vec::with_capacity(parametros.operaciones.len());
    for operacion in parametros.operaciones {
        resultados.push(aplicar_operacion(&coleccion, operacion).await);
    }

    Ok(resultados)
}

/// Guarda server-side obligatoria: nunca confiar en que el frontend limite
/// la cantidad de operaciones por llamada.
fn validar_cantidad_operaciones(cantidad: usize) -> Result<(), AppError> {
    if cantidad > MAX_OPERACIONES_SINCRONIZACION {
        return Err(AppError::Mensaje(format!(
            "No se pueden aplicar más de {MAX_OPERACIONES_SINCRONIZACION} operaciones de sincronización en una sola llamada (se recibieron {cantidad})"
        )));
    }

    Ok(())
}

async fn aplicar_operacion(
    coleccion: &Collection<Document>,
    operacion: OperacionSincronizacion,
) -> ResultadoOperacion {
    let id = operacion.id.clone();

    let resultado = match operacion.accion.as_str() {
        "insertar" => aplicar_insertar(coleccion, operacion).await,
        "reemplazar" => aplicar_reemplazar(coleccion, operacion).await,
        "eliminar" => aplicar_eliminar(coleccion, operacion).await,
        otra => Err(format!("Acción de sincronización desconocida: {otra}")),
    };

    match resultado {
        Ok(()) => ResultadoOperacion {
            id,
            exito: true,
            error: None,
        },
        Err(error) => ResultadoOperacion {
            id,
            exito: false,
            error: Some(error),
        },
    }
}

/// Inserta conservando el `_id` tal cual viene en el documento (no se borra
/// ni se regenera): la sincronización busca reproducir en destino el mismo
/// documento visto en origen, `_id` incluido.
async fn aplicar_insertar(
    coleccion: &Collection<Document>,
    operacion: OperacionSincronizacion,
) -> Result<(), String> {
    let documento = operacion
        .documento
        .ok_or_else(|| "La operación de inserción requiere un documento".to_string())?;
    let documento = json_a_documento(documento).map_err(|error| error.to_string())?;

    coleccion
        .insert_one(documento)
        .await
        .map_err(|error| error.to_string())?;

    Ok(())
}

async fn aplicar_reemplazar(
    coleccion: &Collection<Document>,
    operacion: OperacionSincronizacion,
) -> Result<(), String> {
    let documento = operacion
        .documento
        .ok_or_else(|| "La operación de reemplazo requiere un documento".to_string())?;
    let filtro = construir_filtro_por_id(operacion.id).map_err(|error| error.to_string())?;
    let mut documento = json_a_documento(documento).map_err(|error| error.to_string())?;
    // Mongo rechaza un `replace_one` que intente alterar el `_id`.
    documento.remove("_id");

    let resultado = coleccion
        .replace_one(filtro, documento)
        .await
        .map_err(|error| error.to_string())?;
    if resultado.matched_count == 0 {
        return Err("No se encontró el documento a reemplazar".to_string());
    }

    Ok(())
}

async fn aplicar_eliminar(
    coleccion: &Collection<Document>,
    operacion: OperacionSincronizacion,
) -> Result<(), String> {
    let filtro = construir_filtro_por_id(operacion.id).map_err(|error| error.to_string())?;

    let resultado = coleccion
        .delete_one(filtro)
        .await
        .map_err(|error| error.to_string())?;
    if resultado.deleted_count == 0 {
        return Err("No se encontró el documento a eliminar".to_string());
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calcular_diferencias_todo_igual() {
        let doc1 = serde_json::json!({ "_id": "1", "nombre": "a" });
        let doc2 = serde_json::json!({ "_id": "2", "nombre": "b" });

        let mut origen = HashMap::new();
        origen.insert("1".to_string(), doc1.clone());
        origen.insert("2".to_string(), doc2.clone());

        let mut destino = HashMap::new();
        destino.insert("1".to_string(), doc1);
        destino.insert("2".to_string(), doc2);

        let (solo_en_origen, solo_en_destino, diferentes, identicos) =
            calcular_diferencias(origen, destino);

        assert!(solo_en_origen.is_empty());
        assert!(solo_en_destino.is_empty());
        assert!(diferentes.is_empty());
        assert_eq!(identicos, 2);
    }

    #[test]
    fn calcular_diferencias_todo_distinto() {
        let doc_origen = serde_json::json!({ "_id": "1", "nombre": "a" });
        let doc_destino = serde_json::json!({ "_id": "1", "nombre": "b" });

        let mut origen = HashMap::new();
        origen.insert("1".to_string(), doc_origen.clone());

        let mut destino = HashMap::new();
        destino.insert("1".to_string(), doc_destino.clone());

        let (solo_en_origen, solo_en_destino, diferentes, identicos) =
            calcular_diferencias(origen, destino);

        assert!(solo_en_origen.is_empty());
        assert!(solo_en_destino.is_empty());
        assert_eq!(identicos, 0);
        assert_eq!(diferentes.len(), 1);
        assert_eq!(diferentes[0].id, serde_json::json!("1"));
        assert_eq!(diferentes[0].origen, doc_origen);
        assert_eq!(diferentes[0].destino, doc_destino);
    }

    #[test]
    fn calcular_diferencias_solo_en_un_lado() {
        let doc_origen = serde_json::json!({ "_id": "1", "nombre": "a" });
        let doc_destino = serde_json::json!({ "_id": "2", "nombre": "b" });

        let mut origen = HashMap::new();
        origen.insert("1".to_string(), doc_origen.clone());

        let mut destino = HashMap::new();
        destino.insert("2".to_string(), doc_destino.clone());

        let (solo_en_origen, solo_en_destino, diferentes, identicos) =
            calcular_diferencias(origen, destino);

        assert_eq!(solo_en_origen, vec![doc_origen]);
        assert_eq!(solo_en_destino, vec![doc_destino]);
        assert!(diferentes.is_empty());
        assert_eq!(identicos, 0);
    }

    #[test]
    fn calcular_diferencias_mezcla_de_los_tres_casos() {
        let identico = serde_json::json!({ "_id": "1", "nombre": "igual" });
        let distinto_origen = serde_json::json!({ "_id": "2", "nombre": "a" });
        let distinto_destino = serde_json::json!({ "_id": "2", "nombre": "b" });
        let solo_origen = serde_json::json!({ "_id": "3", "nombre": "solo-origen" });
        let solo_destino = serde_json::json!({ "_id": "4", "nombre": "solo-destino" });

        let mut origen = HashMap::new();
        origen.insert("1".to_string(), identico.clone());
        origen.insert("2".to_string(), distinto_origen.clone());
        origen.insert("3".to_string(), solo_origen.clone());

        let mut destino = HashMap::new();
        destino.insert("1".to_string(), identico);
        destino.insert("2".to_string(), distinto_destino.clone());
        destino.insert("4".to_string(), solo_destino.clone());

        let (solo_en_origen, solo_en_destino, diferentes, identicos) =
            calcular_diferencias(origen, destino);

        assert_eq!(solo_en_origen, vec![solo_origen]);
        assert_eq!(solo_en_destino, vec![solo_destino]);
        assert_eq!(identicos, 1);
        assert_eq!(diferentes.len(), 1);
        assert_eq!(diferentes[0].origen, distinto_origen);
        assert_eq!(diferentes[0].destino, distinto_destino);
    }

    #[test]
    fn validar_cantidad_operaciones_acepta_hasta_el_maximo() {
        assert!(validar_cantidad_operaciones(MAX_OPERACIONES_SINCRONIZACION).is_ok());
    }

    #[test]
    fn validar_cantidad_operaciones_rechaza_por_encima_del_maximo() {
        let resultado = validar_cantidad_operaciones(MAX_OPERACIONES_SINCRONIZACION + 1);

        assert!(resultado.is_err());
    }
}
