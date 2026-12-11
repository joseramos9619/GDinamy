use serde::Deserialize;
use tauri::AppHandle;

use crate::error::AppError;
use crate::sidecar::config_file::{escribir_config_uri, escribir_query_file};
use crate::sidecar::events::ejecutar_sidecar;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosExportacion {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub archivo: String,
    /// Formato del archivo de salida: `"json"` o `"csv"`.
    pub formato: String,
    /// Obligatorio cuando `formato == "csv"`: lista de campos a exportar.
    pub campos: Option<Vec<String>>,
    pub consulta: Option<serde_json::Value>,
    /// Solo aplica a JSON: exporta un único arreglo en vez de un documento por línea.
    pub arreglo_json: bool,
    /// Solo aplica a JSON: formatea la salida con sangría legible.
    pub formato_legible: bool,
    pub canal_progreso: String,
}

/// Arma los argumentos de `mongoexport` a partir de los parámetros de la exportación.
/// Separado de `run_export` para poder probarlo sin depender de Tauri/sidecars.
fn construir_argumentos(
    parametros: &ParametrosExportacion,
    config_path: &str,
    query_path: Option<&str>,
) -> Result<Vec<String>, AppError> {
    let mut args = vec![
        format!("--config={config_path}"),
        format!("--db={}", parametros.base_datos),
        format!("--collection={}", parametros.coleccion),
        format!("--out={}", parametros.archivo),
        format!("--type={}", parametros.formato),
    ];

    if parametros.formato == "csv" {
        let campos = parametros
            .campos
            .as_ref()
            .filter(|campos| !campos.is_empty())
            .ok_or_else(|| {
                AppError::Mensaje(
                    "Se requiere al menos un campo para exportar en formato CSV".into(),
                )
            })?;
        args.push(format!("--fields={}", campos.join(",")));
    }

    if let Some(query_path) = query_path {
        args.push(format!("--queryFile={query_path}"));
    }

    if parametros.formato == "json" {
        if parametros.arreglo_json {
            args.push("--jsonArray".to_string());
        }
        if parametros.formato_legible {
            args.push("--pretty".to_string());
        }
    }

    Ok(args)
}

#[tauri::command]
pub async fn run_export(
    app: AppHandle,
    parametros: ParametrosExportacion,
) -> Result<(), AppError> {
    let config = escribir_config_uri(&parametros.uri)?;
    let config_path = config.path().to_string_lossy().to_string();

    // Mantener el archivo temporal vivo hasta después de ejecutar el sidecar.
    let _archivo_query = match &parametros.consulta {
        Some(query) => Some(escribir_query_file(query)?),
        None => None,
    };
    let query_path = _archivo_query
        .as_ref()
        .map(|archivo| archivo.path().to_string_lossy().to_string());

    let args = construir_argumentos(&parametros, &config_path, query_path.as_deref())?;

    ejecutar_sidecar(&app, "mongoexport", args, &parametros.canal_progreso).await
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parametros_base() -> ParametrosExportacion {
        ParametrosExportacion {
            uri: "mongodb://localhost:27017".to_string(),
            base_datos: "basePrueba".to_string(),
            coleccion: "coleccionPrueba".to_string(),
            archivo: "/tmp/datos.json".to_string(),
            formato: "json".to_string(),
            campos: None,
            consulta: None,
            arreglo_json: false,
            formato_legible: false,
            canal_progreso: "exportacion://progreso/1".to_string(),
        }
    }

    #[test]
    fn construye_argumentos_basicos_para_json() {
        let parametros = parametros_base();

        let args = construir_argumentos(&parametros, "/tmp/config.yaml", None)
            .expect("debería poder construir los argumentos");

        assert_eq!(
            args,
            vec![
                "--config=/tmp/config.yaml",
                "--db=basePrueba",
                "--collection=coleccionPrueba",
                "--out=/tmp/datos.json",
                "--type=json",
            ]
        );
    }

    #[test]
    fn falla_sin_campos_cuando_el_formato_es_csv() {
        let mut parametros = parametros_base();
        parametros.formato = "csv".to_string();

        let resultado = construir_argumentos(&parametros, "/tmp/config.yaml", None);

        assert!(resultado.is_err());
    }

    #[test]
    fn falla_con_campos_vacios_cuando_el_formato_es_csv() {
        let mut parametros = parametros_base();
        parametros.formato = "csv".to_string();
        parametros.campos = Some(vec![]);

        let resultado = construir_argumentos(&parametros, "/tmp/config.yaml", None);

        assert!(resultado.is_err());
    }

    #[test]
    fn agrega_fields_separados_por_coma_para_csv() {
        let mut parametros = parametros_base();
        parametros.formato = "csv".to_string();
        parametros.campos = Some(vec!["nombre".to_string(), "edad".to_string()]);

        let args = construir_argumentos(&parametros, "/tmp/config.yaml", None)
            .expect("debería poder construir los argumentos");

        assert!(args.contains(&"--fields=nombre,edad".to_string()));
    }

    #[test]
    fn agrega_query_file_cuando_se_provee() {
        let parametros = parametros_base();

        let args = construir_argumentos(&parametros, "/tmp/config.yaml", Some("/tmp/query.json"))
            .expect("debería poder construir los argumentos");

        assert!(args.contains(&"--queryFile=/tmp/query.json".to_string()));
    }

    #[test]
    fn agrega_json_array_y_pretty_solo_para_json() {
        let mut parametros = parametros_base();
        parametros.arreglo_json = true;
        parametros.formato_legible = true;

        let args = construir_argumentos(&parametros, "/tmp/config.yaml", None)
            .expect("debería poder construir los argumentos");

        assert!(args.contains(&"--jsonArray".to_string()));
        assert!(args.contains(&"--pretty".to_string()));
    }

    #[test]
    fn no_agrega_json_array_ni_pretty_para_csv() {
        let mut parametros = parametros_base();
        parametros.formato = "csv".to_string();
        parametros.campos = Some(vec!["nombre".to_string()]);
        parametros.arreglo_json = true;
        parametros.formato_legible = true;

        let args = construir_argumentos(&parametros, "/tmp/config.yaml", None)
            .expect("debería poder construir los argumentos");

        assert!(!args.contains(&"--jsonArray".to_string()));
        assert!(!args.contains(&"--pretty".to_string()));
    }
}
