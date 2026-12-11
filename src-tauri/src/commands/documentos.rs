use futures_util::stream::TryStreamExt;
use mongodb::bson::{doc, Document};
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::error::AppError;
use crate::mongo::client::get_or_create_client;
use crate::mongo::json::{documento_a_json, json_a_documento};
use crate::state::AppState;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosBusqueda {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub filtro: Option<serde_json::Value>,
    pub pagina: u64,
    pub tamano_pagina: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultadoBusqueda {
    pub documentos: Vec<serde_json::Value>,
    pub total: u64,
}

#[tauri::command]
pub async fn buscar_documentos(
    state: State<'_, AppState>,
    parametros: ParametrosBusqueda,
) -> Result<ResultadoBusqueda, AppError> {
    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion = client
        .database(&parametros.base_datos)
        .collection::<Document>(&parametros.coleccion);

    // Límite server-side obligatorio: nunca confiar en que el frontend mande
    // un tamaño de página razonable. Ninguna colección debe cargarse
    // completa a memoria.
    let tamano_pagina = parametros.tamano_pagina.clamp(1, 200);
    let filtro = json_a_documento(parametros.filtro.unwrap_or_else(|| serde_json::json!({})))?;

    let cursor = coleccion
        .find(filtro.clone())
        .skip(parametros.pagina * tamano_pagina as u64)
        .limit(tamano_pagina)
        // Orden fijo por `_id` ascendente: alcance deliberado de v1, no una omisión.
        .sort(doc! { "_id": 1 })
        .await?;
    let documentos: Vec<Document> = cursor.try_collect().await?;

    // Re-cuenta en cada página respetando el filtro; `estimated_document_count`
    // no sirve acá porque ignora el filtro. Limitación conocida y aceptada en v1.
    let total = coleccion.count_documents(filtro).await?;

    Ok(ResultadoBusqueda {
        documentos: documentos.into_iter().map(documento_a_json).collect(),
        total,
    })
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosInsertar {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub documento: serde_json::Value,
}

#[tauri::command]
pub async fn insertar_documento(
    state: State<'_, AppState>,
    parametros: ParametrosInsertar,
) -> Result<serde_json::Value, AppError> {
    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion = client
        .database(&parametros.base_datos)
        .collection::<Document>(&parametros.coleccion);

    let mut documento = json_a_documento(parametros.documento)?;
    let resultado = coleccion.insert_one(documento.clone()).await?;
    // Reconstruimos el documento insertado nosotros mismos con el `inserted_id`
    // devuelto, en vez de hacer un segundo viaje de red con `find_one`.
    documento.insert("_id", resultado.inserted_id);

    Ok(documento_a_json(documento))
}

/// Arma el filtro `{"_id": id}` dejando que Mongo resuelva el tipo BSON
/// correcto del `_id` sin importar su forma de origen (`{"$oid": "..."}`,
/// string o número plano).
fn construir_filtro_por_id(id: serde_json::Value) -> Result<Document, AppError> {
    json_a_documento(serde_json::json!({ "_id": id }))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosActualizar {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub id: serde_json::Value,
    pub documento: serde_json::Value,
}

#[tauri::command]
pub async fn actualizar_documento(
    state: State<'_, AppState>,
    parametros: ParametrosActualizar,
) -> Result<(), AppError> {
    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion = client
        .database(&parametros.base_datos)
        .collection::<Document>(&parametros.coleccion);

    let filtro = construir_filtro_por_id(parametros.id)?;
    let mut documento = json_a_documento(parametros.documento)?;
    // Mongo rechaza un `replace_one` que intente alterar el `_id`.
    documento.remove("_id");

    let resultado = coleccion.replace_one(filtro, documento).await?;
    if resultado.matched_count == 0 {
        return Err(AppError::Mensaje(
            "No se encontró el documento a actualizar".to_string(),
        ));
    }

    Ok(())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosEliminar {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub id: serde_json::Value,
}

#[tauri::command]
pub async fn eliminar_documento(
    state: State<'_, AppState>,
    parametros: ParametrosEliminar,
) -> Result<(), AppError> {
    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion = client
        .database(&parametros.base_datos)
        .collection::<Document>(&parametros.coleccion);

    let filtro = construir_filtro_por_id(parametros.id)?;
    let resultado = coleccion.delete_one(filtro).await?;
    if resultado.deleted_count == 0 {
        return Err(AppError::Mensaje(
            "No se encontró el documento a eliminar".to_string(),
        ));
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use mongodb::bson::doc;

    use super::*;

    #[test]
    fn construir_filtro_por_id_con_object_id_extjson() {
        let id = serde_json::json!({ "$oid": "507f1f77bcf86cd799439011" });

        let filtro = construir_filtro_por_id(id).expect("debería construir el filtro");

        assert_eq!(
            filtro
                .get_object_id("_id")
                .expect("debería ser un ObjectId"),
            mongodb::bson::oid::ObjectId::parse_str("507f1f77bcf86cd799439011").unwrap()
        );
    }

    #[test]
    fn construir_filtro_por_id_con_valor_plano() {
        let id = serde_json::json!("identificador-manual");

        let filtro = construir_filtro_por_id(id).expect("debería construir el filtro");

        assert_eq!(filtro, doc! { "_id": "identificador-manual" });
    }
}
