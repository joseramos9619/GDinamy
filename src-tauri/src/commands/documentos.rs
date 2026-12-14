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
pub struct ParametrosBusqueda {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub filtro: Option<serde_json::Value>,
    pub pagina: u64,
    pub tamano_pagina: i64,
    /// Campos a incluir en la proyección; `None` o lista vacía trae el documento completo.
    pub proyeccion: Option<Vec<String>>,
    /// Campo por el que ordenar; `None` o vacío usa `_id` (comportamiento de v1).
    pub orden_campo: Option<String>,
    /// `true` = ascendente (1), `false` = descendente (-1).
    pub orden_ascendente: bool,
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
    let orden = construir_orden(parametros.orden_campo, parametros.orden_ascendente);
    let proyeccion = construir_proyeccion(parametros.proyeccion);

    let mut busqueda = coleccion
        .find(filtro.clone())
        .skip(parametros.pagina * tamano_pagina as u64)
        .limit(tamano_pagina)
        .sort(orden);
    if let Some(proyeccion) = proyeccion {
        busqueda = busqueda.projection(proyeccion);
    }
    let cursor = busqueda.await?;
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
///
/// `pub(crate)` para que `commands::comparacion` pueda reusarla al aplicar
/// operaciones de sincronización sobre el destino, sin duplicar esta lógica.
pub(crate) fn construir_filtro_por_id(id: serde_json::Value) -> Result<Document, AppError> {
    json_a_documento(serde_json::json!({ "_id": id }))
}

/// Arma el documento de orden para `.sort()`. El campo llega en runtime (no es
/// literal), por eso se construye con `Document::new()` + `.insert(...)` en vez
/// del macro `doc!`, que exige claves conocidas en tiempo de compilación.
fn construir_orden(campo: Option<String>, ascendente: bool) -> Document {
    let orden_campo = campo
        .filter(|campo| !campo.trim().is_empty())
        .unwrap_or_else(|| "_id".to_string());
    let mut orden = Document::new();
    orden.insert(orden_campo, if ascendente { 1 } else { -1 });
    orden
}

/// Arma el documento de proyección a partir de la lista de campos pedida por
/// el usuario. Siempre incluye `_id` (sin duplicarlo si ya estaba en la
/// lista); si no queda ningún campo válido devuelve `None` para traer el
/// documento completo, igual que el comportamiento de v1.
fn construir_proyeccion(campos: Option<Vec<String>>) -> Option<Document> {
    let campos: Vec<String> = campos
        .unwrap_or_default()
        .into_iter()
        .map(|campo| campo.trim().to_string())
        .filter(|campo| !campo.is_empty())
        .collect();

    if campos.is_empty() {
        return None;
    }

    let mut proyeccion = Document::new();
    proyeccion.insert("_id", 1);
    for campo in campos {
        if campo != "_id" {
            proyeccion.insert(campo, 1);
        }
    }

    Some(proyeccion)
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

    #[test]
    fn construir_orden_por_defecto_usa_id_ascendente_cuando_no_hay_campo() {
        let orden = construir_orden(None, true);

        assert_eq!(orden, doc! { "_id": 1 });
    }

    #[test]
    fn construir_orden_por_defecto_usa_id_cuando_el_campo_esta_vacio_o_en_blanco() {
        assert_eq!(
            construir_orden(Some("".to_string()), true),
            doc! { "_id": 1 }
        );
        assert_eq!(
            construir_orden(Some("   ".to_string()), true),
            doc! { "_id": 1 }
        );
    }

    #[test]
    fn construir_orden_respeta_el_campo_y_la_direccion_pedidos() {
        assert_eq!(
            construir_orden(Some("nombre".to_string()), true),
            doc! { "nombre": 1 }
        );
        assert_eq!(
            construir_orden(Some("nombre".to_string()), false),
            doc! { "nombre": -1 }
        );
    }

    #[test]
    fn construir_proyeccion_none_cuando_no_se_piden_campos() {
        assert_eq!(construir_proyeccion(None), None);
        assert_eq!(construir_proyeccion(Some(vec![])), None);
        assert_eq!(
            construir_proyeccion(Some(vec!["".to_string(), "   ".to_string()])),
            None
        );
    }

    #[test]
    fn construir_proyeccion_incluye_id_aunque_no_se_pida_explicitamente() {
        let proyeccion =
            construir_proyeccion(Some(vec!["nombre".to_string()])).expect("debería proyectar");

        assert_eq!(proyeccion, doc! { "_id": 1, "nombre": 1 });
    }

    #[test]
    fn construir_proyeccion_no_duplica_id_si_el_usuario_ya_lo_incluyo() {
        let proyeccion = construir_proyeccion(Some(vec!["_id".to_string(), "nombre".to_string()]))
            .expect("debería proyectar");

        assert_eq!(proyeccion, doc! { "_id": 1, "nombre": 1 });
    }
}
