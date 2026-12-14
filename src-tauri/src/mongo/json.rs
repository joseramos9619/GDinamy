use mongodb::bson::{Bson, Document};

use crate::error::AppError;

/// Convierte un documento BSON a JSON "relaxed extended" (ej. `ObjectId` como
/// `{"$oid": "..."}`), la representación que consume el frontend.
pub fn documento_a_json(documento: Document) -> serde_json::Value {
    Bson::Document(documento).into_relaxed_extjson()
}

/// Convierte un JSON (incluyendo extended JSON relajado, ej. `{"$oid": "..."}`)
/// a un documento BSON. Devuelve `Err` en vez de hacer panic si el JSON no
/// representa un documento válido.
pub fn json_a_documento(valor: serde_json::Value) -> Result<Document, AppError> {
    serde_json::from_value(valor).map_err(AppError::Json)
}

#[cfg(test)]
mod tests {
    use mongodb::bson::{doc, oid::ObjectId};

    use super::*;

    #[test]
    fn documento_a_json_y_json_a_documento_hacen_round_trip_con_object_id() {
        let id = ObjectId::new();
        let documento = doc! { "_id": id, "nombre": "ejemplo" };

        let json = documento_a_json(documento.clone());
        let documento_reconstruido =
            json_a_documento(json).expect("debería poder reconstruir el documento");

        assert_eq!(documento_reconstruido, documento);
    }

    #[test]
    fn documento_a_json_y_json_a_documento_hacen_round_trip_con_documento_plano() {
        let documento = doc! {
            "estado": "activo",
            "edad": 30,
            "etiquetas": ["a", "b", "c"],
        };

        let json = documento_a_json(documento.clone());
        let documento_reconstruido =
            json_a_documento(json).expect("debería poder reconstruir el documento");

        assert_eq!(documento_reconstruido, documento);
    }

    #[test]
    fn json_a_documento_devuelve_err_para_json_invalido_como_documento() {
        let valor = serde_json::json!(["no", "es", "un", "documento"]);

        let resultado = json_a_documento(valor);

        assert!(resultado.is_err());
    }
}
