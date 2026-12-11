use serde::Deserialize;
use tauri::AppHandle;

use crate::error::AppError;
use crate::sidecar::config_file::escribir_config_uri;
use crate::sidecar::events::ejecutar_sidecar;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParametrosImportacion {
    pub uri: String,
    pub base_datos: String,
    pub coleccion: String,
    pub archivo: String,
    /// Formato del archivo de origen: `"json"`, `"csv"` o `"tsv"`.
    pub formato: String,
    /// Solo aplica a CSV/TSV: la primera línea del archivo trae los nombres de campo.
    pub con_cabecera: bool,
    /// Solo aplica a JSON: el archivo es un único arreglo en vez de un documento por línea.
    pub arreglo_json: bool,
    pub eliminar_antes: bool,
    pub canal_progreso: String,
}

/// Arma los argumentos de `mongoimport` a partir de los parámetros de la importación.
/// Separado de `run_import` para poder probarlo sin depender de Tauri/sidecars.
fn construir_argumentos(parametros: &ParametrosImportacion, config_path: &str) -> Vec<String> {
    let mut args = vec![
        format!("--config={config_path}"),
        format!("--db={}", parametros.base_datos),
        format!("--collection={}", parametros.coleccion),
        format!("--file={}", parametros.archivo),
        format!("--type={}", parametros.formato),
    ];

    if parametros.con_cabecera && (parametros.formato == "csv" || parametros.formato == "tsv") {
        args.push("--headerline".to_string());
    }

    if parametros.arreglo_json && parametros.formato == "json" {
        args.push("--jsonArray".to_string());
    }

    if parametros.eliminar_antes {
        args.push("--drop".to_string());
    }

    args
}

#[tauri::command]
pub async fn run_import(
    app: AppHandle,
    parametros: ParametrosImportacion,
) -> Result<(), AppError> {
    let config = escribir_config_uri(&parametros.uri)?;
    let config_path = config.path().to_string_lossy().to_string();

    let args = construir_argumentos(&parametros, &config_path);

    ejecutar_sidecar(&app, "mongoimport", args, &parametros.canal_progreso).await
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parametros_base() -> ParametrosImportacion {
        ParametrosImportacion {
            uri: "mongodb://localhost:27017".to_string(),
            base_datos: "basePrueba".to_string(),
            coleccion: "coleccionPrueba".to_string(),
            archivo: "/tmp/datos.json".to_string(),
            formato: "json".to_string(),
            con_cabecera: false,
            arreglo_json: false,
            eliminar_antes: false,
            canal_progreso: "importacion://progreso/1".to_string(),
        }
    }

    #[test]
    fn construye_argumentos_basicos_para_json() {
        let parametros = parametros_base();

        let args = construir_argumentos(&parametros, "/tmp/config.yaml");

        assert_eq!(
            args,
            vec![
                "--config=/tmp/config.yaml",
                "--db=basePrueba",
                "--collection=coleccionPrueba",
                "--file=/tmp/datos.json",
                "--type=json",
            ]
        );
    }

    #[test]
    fn agrega_headerline_solo_para_csv_tsv_con_cabecera() {
        let mut parametros = parametros_base();
        parametros.formato = "csv".to_string();
        parametros.con_cabecera = true;

        let args = construir_argumentos(&parametros, "/tmp/config.yaml");

        assert!(args.contains(&"--headerline".to_string()));
    }

    #[test]
    fn no_agrega_headerline_para_json() {
        let mut parametros = parametros_base();
        parametros.con_cabecera = true;

        let args = construir_argumentos(&parametros, "/tmp/config.yaml");

        assert!(!args.contains(&"--headerline".to_string()));
    }

    #[test]
    fn agrega_json_array_solo_para_json() {
        let mut parametros = parametros_base();
        parametros.arreglo_json = true;

        let args = construir_argumentos(&parametros, "/tmp/config.yaml");

        assert!(args.contains(&"--jsonArray".to_string()));
    }

    #[test]
    fn agrega_drop_cuando_eliminar_antes_es_true() {
        let mut parametros = parametros_base();
        parametros.eliminar_antes = true;

        let args = construir_argumentos(&parametros, "/tmp/config.yaml");

        assert!(args.contains(&"--drop".to_string()));
    }
}
