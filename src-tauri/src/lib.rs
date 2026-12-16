mod commands;
mod error;
mod mongo;
mod sidecar;
mod state;

use commands::agregacion::ejecutar_agregacion;
use commands::comparacion::{aplicar_sincronizacion, comparar_colecciones};
use commands::conexion::{list_collections, list_databases, test_connection};
use commands::documentos::{
    actualizar_documento, buscar_documentos, eliminar_documento, insertar_documento,
};
use commands::esquema::inferir_esquema;
use commands::exportacion::run_export;
use commands::importacion::run_import;
use commands::indices::{crear_indice, eliminar_indice, listar_indices};
use commands::respaldo::run_backup;
use commands::restauracion::run_restore;
use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            test_connection,
            list_databases,
            list_collections,
            run_backup,
            run_restore,
            run_import,
            run_export,
            buscar_documentos,
            insertar_documento,
            actualizar_documento,
            eliminar_documento,
            listar_indices,
            crear_indice,
            eliminar_indice,
            inferir_esquema,
            ejecutar_agregacion,
            comparar_colecciones,
            aplicar_sincronizacion,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
