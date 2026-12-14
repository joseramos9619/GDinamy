use serde::Serialize;

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("{}", traducir_error_mongo(.0))]
    Mongo(#[from] mongodb::error::Error),

    #[error("Error de E/S: {0}")]
    Io(#[from] std::io::Error),

    #[error("Error al ejecutar el proceso: {0}")]
    Shell(#[from] tauri_plugin_shell::Error),

    #[error("Error de JSON: {0}")]
    Json(#[from] serde_json::Error),

    #[error("{0}")]
    Mensaje(String),
}

/// Traduce los `ErrorKind` más frecuentes del driver de MongoDB a mensajes en
/// español entendibles para el usuario final, agregando el detalle técnico
/// original del driver entre paréntesis. Para cualquier otro `ErrorKind` no
/// contemplado explícitamente, se devuelve el mensaje original del driver tal
/// cual, sin traducir.
fn traducir_error_mongo(err: &mongodb::error::Error) -> String {
    match &*err.kind {
        mongodb::error::ErrorKind::Authentication { .. } => format!(
            "No se pudo autenticar con la base de datos. Verificá el usuario y la contraseña de la conexión. (detalle: {err})"
        ),
        mongodb::error::ErrorKind::ServerSelection { .. } => format!(
            "No se pudo conectar con el servidor. Verificá que esté en ejecución y accesible en la red. (detalle: {err})"
        ),
        mongodb::error::ErrorKind::DnsResolve { .. } => format!(
            "No se pudo resolver el host de la conexión. Verificá la dirección en la URI. (detalle: {err})"
        ),
        _ => err.to_string(),
    }
}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mensaje_se_serializa_como_string_plano() {
        let err = AppError::Mensaje("algo salió mal".to_string());

        let serializado = serde_json::to_string(&err).expect("debería poder serializarse");

        assert_eq!(serializado, "\"algo salió mal\"");
    }

    // `mongodb::error::ErrorKind::Authentication/ServerSelection/DnsResolve` están
    // marcados `#[non_exhaustive]` a nivel de variante: el driver no permite
    // construirlos con una expresión de struct literal fuera de su propio crate
    // (falla con E0639), así que para probar `traducir_error_mongo` con esos
    // casos hace falta provocar un error real contra el driver.

    /// Fuerza un `ErrorKind::ServerSelection`: nadie escucha en el puerto (lo
    /// reservamos y liberamos para obtener uno libre), así que el driver agota
    /// `serverSelectionTimeoutMS` sin encontrar un servidor. No requiere red ni
    /// un mongod real.
    #[test]
    fn traduce_error_de_seleccion_de_servidor() {
        let listener =
            std::net::TcpListener::bind("127.0.0.1:0").expect("no se pudo reservar un puerto");
        let puerto = listener.local_addr().unwrap().port();
        drop(listener);

        let uri = format!(
            "mongodb://127.0.0.1:{puerto}/?directConnection=true&serverSelectionTimeoutMS=300&connectTimeoutMS=300"
        );

        let resultado = tauri::async_runtime::block_on(async move {
            let opciones = mongodb::options::ClientOptions::parse(&uri).await?;
            let cliente = mongodb::Client::with_options(opciones)?;
            cliente
                .database("admin")
                .run_command(mongodb::bson::doc! { "ping": 1 })
                .await
        });

        let err = resultado.expect_err("se esperaba un error de selección de servidor");
        assert!(matches!(
            *err.kind,
            mongodb::error::ErrorKind::ServerSelection { .. }
        ));

        let mensaje = traducir_error_mongo(&err);

        assert!(mensaje.contains("No se pudo conectar con el servidor"));
        assert!(mensaje.contains("(detalle:"));
    }

    /// Fuerza un `ErrorKind::Authentication`: `MONGODB-CR` fue removido del
    /// driver, así que falla del lado del cliente al armar el mensaje de
    /// autenticación especulativa, antes de escribir nada en el socket.
    /// Usamos `loadBalanced=true` para que el driver omita el monitoreo SDAM
    /// (que sí necesitaría un "hello" real de un mongod) y arme la conexión de
    /// la operación directamente; por eso alcanza con un listener local que
    /// solo acepta la conexión TCP, sin implementar el protocolo de wire de
    /// Mongo ni levantar un mongod real.
    #[test]
    fn traduce_error_de_autenticacion() {
        let listener =
            std::net::TcpListener::bind("127.0.0.1:0").expect("no se pudo reservar un puerto");
        let puerto = listener.local_addr().unwrap().port();

        std::thread::spawn(move || {
            let mut conexiones_aceptadas = Vec::new();
            for conexion in listener.incoming().flatten() {
                conexiones_aceptadas.push(conexion);
            }
        });

        let uri = format!(
            "mongodb://usuario:clave@127.0.0.1:{puerto}/?authMechanism=MONGODB-CR&loadBalanced=true&serverSelectionTimeoutMS=3000"
        );

        let resultado = tauri::async_runtime::block_on(async move {
            let opciones = mongodb::options::ClientOptions::parse(&uri).await?;
            let cliente = mongodb::Client::with_options(opciones)?;
            cliente
                .database("admin")
                .run_command(mongodb::bson::doc! { "ping": 1 })
                .await
        });

        let err = resultado.expect_err("se esperaba un error de autenticación");
        assert!(matches!(
            *err.kind,
            mongodb::error::ErrorKind::Authentication { .. }
        ));

        let mensaje = traducir_error_mongo(&err);

        assert!(mensaje.contains("No se pudo autenticar con la base de datos"));
        assert!(mensaje.contains("(detalle:"));
    }

    /// Fuerza un `ErrorKind::DnsResolve` real resolviendo un host `mongodb+srv://`
    /// en el dominio reservado `.invalid` (RFC 2606, nunca resuelve). A
    /// diferencia de los otros dos casos, esto sí requiere resolución DNS real,
    /// por lo que se excluye de la corrida normal de `cargo test` (correr con
    /// `cargo test -- --ignored` con red disponible para verificarlo manualmente).
    #[test]
    #[ignore = "requiere resolución DNS real; no se ejecuta en `cargo test` por defecto"]
    fn traduce_error_de_resolucion_dns() {
        let uri =
            "mongodb+srv://gdinamy-dominio-de-prueba-inexistente.invalid/?serverSelectionTimeoutMS=2000";

        let resultado = tauri::async_runtime::block_on(async {
            mongodb::options::ClientOptions::parse(uri).await
        });

        let err = resultado.expect_err("se esperaba un error de resolución DNS");
        assert!(matches!(
            *err.kind,
            mongodb::error::ErrorKind::DnsResolve { .. }
        ));

        let mensaje = traducir_error_mongo(&err);

        assert!(mensaje.contains("No se pudo resolver el host de la conexión"));
        assert!(mensaje.contains("(detalle:"));
    }

    #[test]
    fn deja_sin_traducir_un_error_kind_no_contemplado() {
        let err = mongodb::error::Error::from(mongodb::error::ErrorKind::Shutdown);

        let mensaje = traducir_error_mongo(&err);

        assert_eq!(mensaje, err.to_string());
        assert!(!mensaje.contains("(detalle:"));
    }
}
