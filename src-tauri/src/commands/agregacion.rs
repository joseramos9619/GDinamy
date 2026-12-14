use futures_util::stream::TryStreamExt;
use mongodb::bson::Document;
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::error::AppError;
use crate::mongo::client::get_or_create_client;
use crate::mongo::json::{documento_a_json, json_a_documento};
use crate::state::AppState;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosAgregacion {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub pipeline: Vec<serde_json::Value>,
    pub limite: Option<u32>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultadoAgregacion {
    pub documentos: Vec<serde_json::Value>,
    pub truncado: bool,
}

#[tauri::command]
pub async fn ejecutar_agregacion(
    state: State<'_, AppState>,
    parametros: ParametrosAgregacion,
) -> Result<ResultadoAgregacion, AppError> {
    let pipeline_docs: Vec<Document> = parametros
        .pipeline
        .into_iter()
        .map(json_a_documento)
        .collect::<Result<Vec<Document>, AppError>>()?;

    validar_pipeline_de_solo_lectura(&pipeline_docs)?;

    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion = client
        .database(&parametros.base_datos)
        .collection::<Document>(&parametros.coleccion);

    // Límite server-side obligatorio, mismo criterio que `buscar_documentos`
    // en `documentos.rs`: nunca confiar en que el frontend mande un límite
    // razonable. A diferencia de ese caso, acá el pipeline puede devolver
    // una cantidad arbitraria de documentos (no hay `count_documents` que
    // sirva de referencia), así que se trunca manualmente en memoria en vez
    // de usar `limit()`/`try_collect()` sin tope.
    let limite = parametros.limite.unwrap_or(200).clamp(1, 500) as usize;

    let mut cursor = coleccion.aggregate(pipeline_docs).await?;
    let mut documentos = Vec::new();
    let mut truncado = false;
    while let Some(documento) = cursor.try_next().await? {
        if documentos.len() == limite {
            truncado = true;
            break;
        }
        documentos.push(documento);
    }

    Ok(ResultadoAgregacion {
        documentos: documentos.into_iter().map(documento_a_json).collect(),
        truncado,
    })
}

/// Rechaza cualquier etapa de escritura (`$out`/`$merge`) en un pipeline de
/// agregación. Este explorador es de solo lectura y no tiene un flujo de
/// confirmación de dos pasos para una escritura implícita dentro de un
/// pipeline arbitrario, así que se bloquea directamente antes de tocar la
/// base de datos.
pub fn validar_pipeline_de_solo_lectura(pipeline: &[Document]) -> Result<(), AppError> {
    for etapa in pipeline {
        if etapa.contains_key("$out") || etapa.contains_key("$merge") {
            return Err(AppError::Mensaje(
                "El pipeline contiene una etapa de escritura ($out o $merge), no permitida en este explorador de solo lectura.".to_string(),
            ));
        }
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use mongodb::bson::doc;

    use super::*;

    #[test]
    fn pipeline_de_solo_lectura_sin_out_ni_merge_pasa() {
        let pipeline = vec![
            doc! { "$match": { "estado": "activo" } },
            doc! { "$group": { "_id": "$estado", "total": { "$sum": 1 } } },
            doc! { "$sort": { "total": -1 } },
        ];

        assert!(validar_pipeline_de_solo_lectura(&pipeline).is_ok());
    }

    #[test]
    fn pipeline_con_etapa_out_falla() {
        let pipeline = vec![
            doc! { "$match": { "estado": "activo" } },
            doc! { "$out": "coleccion_destino" },
        ];

        assert!(validar_pipeline_de_solo_lectura(&pipeline).is_err());
    }

    #[test]
    fn pipeline_con_etapa_merge_falla() {
        let pipeline = vec![doc! { "$merge": { "into": "coleccion_destino" } }];

        assert!(validar_pipeline_de_solo_lectura(&pipeline).is_err());
    }
}
