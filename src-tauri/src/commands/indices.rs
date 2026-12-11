use futures_util::stream::TryStreamExt;
use mongodb::bson::Document;
use mongodb::options::IndexOptions;
use mongodb::{Client, Collection, IndexModel};
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::error::AppError;
use crate::mongo::client::get_or_create_client;
use crate::mongo::json::{documento_a_json, json_a_documento};
use crate::state::AppState;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InfoIndice {
    pub nombre: String,
    pub claves: serde_json::Value,
    pub unico: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosListarIndices {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
}

#[tauri::command]
pub async fn listar_indices(
    state: State<'_, AppState>,
    parametros: ParametrosListarIndices,
) -> Result<Vec<InfoIndice>, AppError> {
    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion: Collection<Document> = client
        .database(&parametros.base_datos)
        .collection(&parametros.coleccion);

    let cursor = coleccion.list_indexes().await?;
    let indices: Vec<IndexModel> = cursor.try_collect().await?;

    Ok(indices.into_iter().map(indice_a_info).collect())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosCrearIndice {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub claves: serde_json::Value,
    pub unico: bool,
    pub nombre: Option<String>,
}

#[tauri::command]
pub async fn crear_indice(
    state: State<'_, AppState>,
    parametros: ParametrosCrearIndice,
) -> Result<InfoIndice, AppError> {
    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion: Collection<Document> = client
        .database(&parametros.base_datos)
        .collection(&parametros.coleccion);

    let claves = json_a_documento(parametros.claves)?;
    if claves.is_empty() {
        return Err(AppError::Mensaje(
            "Las claves del índice no pueden estar vacías".to_string(),
        ));
    }
    let modelo = construir_index_model(claves.clone(), parametros.unico, parametros.nombre);

    let resultado = coleccion.create_index(modelo).await?;

    Ok(InfoIndice {
        nombre: resultado.index_name,
        claves: documento_a_json(claves),
        unico: parametros.unico,
    })
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosEliminarIndice {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub nombre: String,
}

#[tauri::command]
pub async fn eliminar_indice(
    state: State<'_, AppState>,
    parametros: ParametrosEliminarIndice,
) -> Result<(), AppError> {
    if parametros.nombre == "_id_" {
        return Err(AppError::Mensaje(
            "No se puede eliminar el índice _id_".to_string(),
        ));
    }

    let client: Client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion: Collection<Document> = client
        .database(&parametros.base_datos)
        .collection(&parametros.coleccion);

    coleccion.drop_index(parametros.nombre).await?;

    Ok(())
}

/// Convierte un `IndexModel` devuelto por `list_indexes` a la forma que
/// consume el frontend. El nombre viene solo de `options.name` (`IndexModel`
/// no expone un getter público para el nombre fuera del crate `mongodb`).
fn indice_a_info(indice: IndexModel) -> InfoIndice {
    let nombre = indice
        .options
        .as_ref()
        .and_then(|opciones| opciones.name.clone())
        .unwrap_or_default();
    let unico = indice
        .options
        .as_ref()
        .and_then(|opciones| opciones.unique)
        .unwrap_or(false);

    InfoIndice {
        nombre,
        claves: documento_a_json(indice.keys),
        unico,
    }
}

/// Arma el `IndexModel` a crear a partir de las claves pedidas por el
/// usuario; `nombre: None` deja que Mongo genere el nombre del lado del
/// servidor (comportamiento estándar del driver).
fn construir_index_model(claves: Document, unico: bool, nombre: Option<String>) -> IndexModel {
    let opciones = IndexOptions::builder()
        .unique(unico)
        .name(nombre)
        .build();

    IndexModel::builder()
        .keys(claves)
        .options(opciones)
        .build()
}

#[cfg(test)]
mod tests {
    use mongodb::bson::doc;

    use super::*;

    #[test]
    fn construir_index_model_refleja_unico_true() {
        let modelo = construir_index_model(doc! { "campo": 1 }, true, None);

        assert_eq!(
            modelo.options.as_ref().and_then(|o| o.unique),
            Some(true)
        );
    }

    #[test]
    fn construir_index_model_refleja_el_nombre_pedido() {
        let modelo = construir_index_model(doc! { "campo": 1 }, false, Some("x".to_string()));

        assert_eq!(
            modelo.options.as_ref().and_then(|o| o.name.clone()),
            Some("x".to_string())
        );
    }

    #[test]
    fn construir_index_model_sin_nombre_no_rompe_y_queda_none() {
        let modelo = construir_index_model(doc! { "campo": -1 }, false, None);

        assert_eq!(modelo.options.as_ref().and_then(|o| o.name.clone()), None);
        assert_eq!(modelo.keys, doc! { "campo": -1 });
    }

    /// `crear_indice` usa `claves.is_empty()` como guarda antes de construir
    /// el `IndexModel`: un documento de claves vacío (ej. `{}` del frontend)
    /// no es un índice válido y debe rechazarse con un error de dominio en
    /// vez de delegar en el mensaje crudo que devolvería el driver de Mongo.
    #[test]
    fn documento_de_claves_vacio_dispara_la_guarda_de_crear_indice() {
        let claves = json_a_documento(serde_json::json!({})).expect("debería convertir a Document");

        assert!(claves.is_empty());
    }

    #[test]
    fn documento_de_claves_no_vacio_no_dispara_la_guarda() {
        let claves =
            json_a_documento(serde_json::json!({ "campo": 1 })).expect("debería convertir a Document");

        assert!(!claves.is_empty());
    }
}
