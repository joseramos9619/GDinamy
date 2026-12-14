use std::collections::HashMap;

use futures_util::stream::TryStreamExt;
use mongodb::bson::{doc, Bson, Document};
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::error::AppError;
use crate::mongo::client::get_or_create_client;
use crate::state::AppState;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosEsquema {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub tamano_muestra: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InfoTipo {
    pub tipo: String,
    pub conteo: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InfoCampo {
    pub nombre: String,
    pub tipos: Vec<InfoTipo>,
    pub presentes: u64,
    pub nulos: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultadoEsquema {
    pub campos: Vec<InfoCampo>,
    pub documentos_muestreados: u64,
}

#[tauri::command]
pub async fn inferir_esquema(
    state: State<'_, AppState>,
    parametros: ParametrosEsquema,
) -> Result<ResultadoEsquema, AppError> {
    let client = get_or_create_client(&state, &parametros.uri).await?;
    let coleccion = client
        .database(&parametros.base_datos)
        .collection::<Document>(&parametros.coleccion);

    // Límite server-side obligatorio: nunca confiar en que el frontend mande
    // un tamaño de muestra razonable (mismo criterio que `buscar_documentos`
    // en `documentos.rs`).
    let tamano_muestra = parametros.tamano_muestra.clamp(1, 1000);

    let pipeline = vec![doc! { "$sample": { "size": tamano_muestra } }];
    let cursor = coleccion.aggregate(pipeline).await?;
    let documentos: Vec<Document> = cursor.try_collect().await?;

    // Tamaño REAL de la muestra devuelta por `$sample`, que puede ser menor
    // al pedido si la colección tiene menos documentos que `tamano_muestra`.
    let documentos_muestreados = documentos.len() as u64;
    let campos = analizar_esquema(&documentos);

    Ok(ResultadoEsquema {
        campos,
        documentos_muestreados,
    })
}

/// Acumulador intermedio por campo mientras se recorre la muestra; se
/// descarta una vez armado el `InfoCampo` final.
struct AcumuladorCampo {
    presentes: u64,
    nulos: u64,
    tipos: HashMap<String, u64>,
}

/// Infiere la forma de los campos de nivel superior a partir de una muestra
/// de documentos. Deliberadamente NO recorre sub-documentos ni arrays
/// anidados — es una decisión de alcance para v1, no una limitación a
/// resolver acá.
///
/// Función pura (sin `async`/Mongo) para poder testearla sin levantar un
/// cliente real.
fn analizar_esquema(documentos: &[Document]) -> Vec<InfoCampo> {
    let mut acumuladores: HashMap<String, AcumuladorCampo> = HashMap::new();

    for documento in documentos {
        for (clave, valor) in documento {
            let acumulador = acumuladores
                .entry(clave.clone())
                .or_insert_with(|| AcumuladorCampo {
                    presentes: 0,
                    nulos: 0,
                    tipos: HashMap::new(),
                });

            acumulador.presentes += 1;
            if matches!(valor, Bson::Null) {
                acumulador.nulos += 1;
            }

            let tipo = format!("{:?}", valor.element_type());
            *acumulador.tipos.entry(tipo).or_insert(0) += 1;
        }
    }

    let mut campos: Vec<InfoCampo> = acumuladores
        .into_iter()
        .map(|(nombre, acumulador)| {
            let mut tipos: Vec<InfoTipo> = acumulador
                .tipos
                .into_iter()
                .map(|(tipo, conteo)| InfoTipo { tipo, conteo })
                .collect();
            // Desempate determinístico dentro de cada campo, mismo criterio
            // que para los campos: conteo descendente, alfabético como
            // desempate.
            tipos.sort_by(|a, b| b.conteo.cmp(&a.conteo).then_with(|| a.tipo.cmp(&b.tipo)));

            InfoCampo {
                nombre,
                tipos,
                presentes: acumulador.presentes,
                nulos: acumulador.nulos,
            }
        })
        .collect();

    // Orden determinístico obligatorio: `HashMap` no garantiza orden de
    // iteración, así que sin este `sort_by` el orden cambiaría entre llamadas.
    campos.sort_by(|a, b| b.presentes.cmp(&a.presentes).then_with(|| a.nombre.cmp(&b.nombre)));

    campos
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn presentes_refleja_solo_los_documentos_que_tienen_el_campo() {
        let documentos = vec![
            doc! { "nombre": "Ana" },
            doc! { "nombre": "Luis", "edad": 30 },
            doc! { "edad": 25 },
        ];

        let campos = analizar_esquema(&documentos);

        let nombre = campos
            .iter()
            .find(|campo| campo.nombre == "nombre")
            .expect("debería existir el campo nombre");
        let edad = campos
            .iter()
            .find(|campo| campo.nombre == "edad")
            .expect("debería existir el campo edad");

        assert_eq!(nombre.presentes, 2);
        assert_eq!(edad.presentes, 2);
    }

    #[test]
    fn tipos_mezclados_entre_documentos_distintos_se_cuentan_por_separado() {
        let documentos = vec![doc! { "valor": "texto" }, doc! { "valor": 42 }];

        let campos = analizar_esquema(&documentos);
        let valor = campos
            .iter()
            .find(|campo| campo.nombre == "valor")
            .expect("debería existir el campo valor");

        assert_eq!(valor.tipos.len(), 2);
        let info_string = valor
            .tipos
            .iter()
            .find(|tipo| tipo.tipo == "String")
            .expect("debería haber una entrada de tipo String");
        let info_int = valor
            .tipos
            .iter()
            .find(|tipo| tipo.tipo == "Int32")
            .expect("debería haber una entrada de tipo Int32");

        assert_eq!(info_string.conteo, 1);
        assert_eq!(info_int.conteo, 1);
    }

    #[test]
    fn null_explicito_se_distingue_de_campo_simplemente_ausente() {
        let documentos = vec![doc! { "campo": Bson::Null }, doc! { "otro": 1 }];

        let campos = analizar_esquema(&documentos);
        let campo = campos
            .iter()
            .find(|campo| campo.nombre == "campo")
            .expect("debería existir el campo");

        // Presente en un solo documento (el que lo trae en null); el que no
        // tiene el campo en absoluto no debe contarse como presente.
        assert_eq!(campo.presentes, 1);
        assert_eq!(campo.nulos, 1);
    }

    #[test]
    fn el_orden_de_salida_es_deterministico_por_presentes_descendente() {
        let documentos = vec![
            doc! { "b": 1, "a": 1, "c": 1 },
            doc! { "b": 2, "a": 2 },
            doc! { "b": 3 },
        ];

        let nombres_primera_corrida: Vec<String> = analizar_esquema(&documentos)
            .into_iter()
            .map(|campo| campo.nombre)
            .collect();
        let nombres_segunda_corrida: Vec<String> = analizar_esquema(&documentos)
            .into_iter()
            .map(|campo| campo.nombre)
            .collect();

        assert_eq!(nombres_primera_corrida, vec!["b", "a", "c"]);
        assert_eq!(nombres_primera_corrida, nombres_segunda_corrida);
    }

    #[test]
    fn el_orden_desempata_alfabeticamente_cuando_presentes_coincide() {
        let documentos = vec![doc! { "zeta": 1, "alfa": 1 }];

        let nombres: Vec<String> = analizar_esquema(&documentos)
            .into_iter()
            .map(|campo| campo.nombre)
            .collect();

        assert_eq!(nombres, vec!["alfa", "zeta"]);
    }
}
