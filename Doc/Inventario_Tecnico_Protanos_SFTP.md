# Inventario Técnico y Especificación de Despliegue Oficial

## Reproceso Manual y Transmisión SFTP de Facturas

| Campo | Valor |
|---|---|
| **Proyecto** | Protano's Bakery |
| **Módulo** | Reproceso Manual y Transmisión SFTP de Facturas (Flanigans) |
| **Tarea** | DEV-1147 |
| **Cliente** | Protano's Bakery |
| **Plataforma** | Oracle NetSuite |
| **Proveedor** | Efficientix |
| **Versión del documento** | 1.0 (Versión Final Oficial de Producción) |
| **Fecha** | Diciembre 2026 |
| **Estado** | Aprobado / Listo para Entrega |
| **Confidencialidad** | Confidencial |
| **Preparado por** | Efficientix |

---

## 1. Objetivo y Alcance Técnico

Implementar una solución robusta y autónoma en Oracle NetSuite para el reproceso manual de facturas electrónicas de **Flanigans** por fecha seleccionada, la generación y resguardo del archivo plano `.txt`, la transmisión segura mediante SFTP, el seguimiento integral en bitácora histórica y la marcación masiva asíncrona de las facturas procesadas.

La arquitectura elimina completamente los IDs fijos (hardcoding) de clientes mediante un registro de configuración dinámica (`[EFX] PB - SFTP Customers`), garantiza la continuidad operativa y utiliza procesamiento desacoplado en segundo plano (Scheduled Script y Map/Reduce) para respetar los límites de gobernanza de NetSuite.

---

## 2. Arquitectura de la Solución Final

```mermaid
flowchart TD
    E1["<b>1. Formulario Suitelet</b><br/><code>customscript_efx_pb_reproceso_sl</code><br/>• Selección explícita de fecha<br/>• Lectura de clientes activos<br/>• Validación y bloqueo doble clic"]
    --> E2["<b>2. Motor Scheduled</b><br/><code>customscript_erpg_sftp_connection</code><br/>• Búsqueda de facturas por fecha<br/>• Construcción del archivo plano .txt<br/>• Guardado en File Cabinet (1440652)"]
    --> E3["<b>3. Transmisión SFTP</b><br/><code>N/sftp + Password GUID</code><br/>• Conexión segura al servidor Flanigans<br/>• Depósito con reemplazo por fecha<br/>• Bitácora SFTP Status = OK"]
    --> E4["<b>4. Notificación por Correo</b><br/><code>N/email</code><br/>• Despacho con archivo .txt adjunto<br/>• Respaldo operativo"]
    --> E5["<b>5. Marcado Masivo Map/Reduce</b><br/><code>customscript_efx_pb_actualizar_mr</code><br/>• Sello custbody_efx_pb_* en Main<br/>• 3 reintentos ante SSS_APP_SERVER_RESTART<br/>• Cierre de Bitácora (Invoices Status = OK)"]
```

---

## 3. Inventario Oficial de Objetos NetSuite

### 3.1. Scripts y Deployments

| Tipo de Script | Script ID | Deployment ID | Archivo Fuente | Estado / Acceso | Propósito y Función |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Suitelet** | `customscript_efx_pb_reproceso_sl` | `customdeploy_efx_pb_reproceso_sl` | `/SuiteScripts/SFTP_Protanos/EFX_PB_ReprocesoFacturas_SL.js` | `RELEASED`<br/>*(Roles autorizados)* | Formulario interactivo de usuario, validación de facturas y encolado asíncrono. |
| **Client Script** | `customscript_efx_pb_reproceso_cs` | Asociado al Suitelet | `/SuiteScripts/SFTP_Protanos/EFX_PB_ReprocesoFacturas_CS.js` | N/A | Validaciones en pantalla, confirmación antes de enviar y refresco de bitácora. |
| **Scheduled** | `customscript_erpg_sftp_connection` | `customdeploy_erpg_sftp_connection` | `/SuiteScripts/SFTP Connection.js` | `NOTSCHEDULED`<br/>*(Invocado on-demand / cron)* | Extracción de datos, armado de archivo `.txt`, transmisión SFTP y envío de correo. |
| **Scheduled (Secundario)** | `customscript_erpg_sftp_connection` | `customdeploy_erpg_sftp_connection_manual` | `/SuiteScripts/SFTP Connection.js` | `NOTSCHEDULED` | Deployment alterno para ejecuciones concurrentes. |
| **Map/Reduce** | `customscript_efx_pb_actualizar_mr` | `customdeploy_efx_pb_actualizar_mr` | `/SuiteScripts/SFTP_Protanos/EFX_PB_ActualizarFacturas_MR.js` | `NOTSCHEDULED`<br/>*(Invocado por Scheduled)* | Marcado masivo asíncrono de facturas con 3 reintentos automáticos. |
| **Suitelet (Utilitario)** | `customscript_efx_pb_gen_pwd_sl` | `customdeploy_efx_pb_gen_pwd_sl` | `/SuiteScripts/SFTP_Protanos/EFX_PB_GenerarPasswordGuid_SL.js` | `RELEASED`<br/>*(Solo Administrador)* | Generador del Password GUID para las credenciales SFTP en NetSuite. |

---

### 3.2. Parámetros del Scheduled Script (`customscript_erpg_sftp_connection`)

| ID del Parámetro | Tipo | Etiqueta | Propósito y Configuración |
| :--- | :--- | :--- | :--- |
| `custscript_erpg_sftp_hostname` | `TEXT` | Hostname | Host del servidor SFTP de Flanigans. |
| `custscript_erpg_sftp_port` | `TEXT` | Port | Puerto de conexión SFTP (Default: `22`). |
| `custscript_erpg_sftp_username` | `TEXT` | Username | Usuario SFTP asignado por Flanigans. |
| `custscript_erpg_sftp_password` | `TEXT` | Password | Password GUID generado en NetSuite para la clave SFTP. |
| `custscript_erpg_resend_internal_ids` | `TEXT` | Resend Internal IDs | Parámetro dinámico inyectado en tiempo de ejecución por el Suitelet con los datos de fecha/facturas a procesar. |

---

### 3.3. Custom Record de Clientes SFTP (`customrecord_efx_pb_sftp_clientes`)
* **Nombre del Registro:** `[EFX] PB - SFTP Customers`
* **Campos:**
  * `custrecord_efx_pb_cliente_ref` *(SELECT a Customer `-2`, Obligatorio)*: Cuenta/local del cliente que participa en la transmisión SFTP hacia Flanigans.

---

### 3.4. Custom Record de Bitácora de Transmisiones (`customrecord_efx_pb_sftp_log`)
* **Nombre del Registro:** `[EFX] PB - SFTP Transmission Logs`
* **Campos:**

| Script ID | Tipo de Dato | Etiqueta | Función |
| :--- | :--- | :--- | :--- |
| `custrecord_efx_pb_log_fecha_solicitada` | `DATE` | Fecha Solicitada | Fecha de facturas procesadas. |
| `custrecord_efx_pb_log_cliente` | `TEXT` | Cliente ID | Nombres / IDs de clientes incluidos. |
| `custrecord_efx_pb_log_usuario` | `SELECT` (`-4`) | Usuario Ejecutor | Usuario de NetSuite que solicitó el reproceso. |
| `custrecord_efx_pb_log_inicio` | `DATETIMETZ` | Fecha/Hora Inicio | Inicio del proceso. |
| `custrecord_efx_pb_log_fin` | `DATETIMETZ` | Fecha/Hora Fin | Finalización del proceso. |
| `custrecord_efx_pb_log_task_id` | `TEXT` | Task ID | ID de la tarea Scheduled de NetSuite. |
| `custrecord_efx_pb_log_estado` | `SELECT` | Estado | Estado de transmisión SFTP (`customlist_efx_pb_estado_envio`). |
| `custrecord_efx_pb_log_num_facturas` | `INTEGER` | Número de Facturas | Cantidad de facturas en el lote. |
| `custrecord_efx_pb_log_ids_procesados` | `CLOBTEXT` | IDs de Facturas Procesadas | Números de transacción (`TranID` / Facturas). |
| `custrecord_efx_pb_log_nombre_archivo` | `TEXT` | Nombre de Archivo | Nombre del archivo generado. |
| `custrecord_efx_pb_log_archivo` | `DOCUMENT` | Archivo Generado | Enlace al archivo en el File Cabinet. |
| `custrecord_efx_pb_log_modo` | `TEXT` | Modo de Envío | Modalidad (`Manual` o `Scheduled`). |
| `custrecord_efx_pb_log_detalle_error` | `CLOBTEXT` | Detalle / Error | Mensaje descriptivo ante fallos. |
| `custrecord_efx_pb_log_estado_facturas` | `SELECT` | Estado Facturas | Estado del marcado de facturas (`customlist_efx_pb_estado_envio`). |
| `custrecord_efx_pb_log_mr_task_id` | `TEXT` | Map/Reduce Task ID | ID de la tarea Map/Reduce. |

---

### 3.5. Custom List de Estados (`customlist_efx_pb_estado_envio`)
* **Nombre:** `EFX PB - Estados Envío SFTP`
* **Valores:**
  1. `val_pendiente` → **Pendiente**
  2. `val_en_proceso` → **En proceso**
  3. `val_ok` → **OK**
  4. `val_sin_facturas` → **Sin facturas**
  5. `val_error` → **Error**

---

### 3.6. Campos Personalizados de Cabecera en Factura (Subtab `TRANSACTIONMAIN`)

| Script ID | Tipo de Dato | Etiqueta | Comportamiento |
| :--- | :--- | :--- | :--- |
| `custbody_efx_pb_enviado_sftp` | `CHECKBOX` | **SFTP Transmitted** | Marcado en `T` cuando la factura ha sido transmitida exitosamente. |
| `custbody_efx_pb_fecha_envio_sftp` | `DATETIMETZ` | **SFTP Transmission Date** | Fecha y hora exacta de la transmisión. |
| `custbody_efx_pb_archivo_sftp` | `DOCUMENT` | **SFTP File** | Enlace directo al archivo `.txt` en el File Cabinet. |

---

### 3.7. Ubicaciones y Entorno de Despliegue

| Elemento | Identificador / Ruta | Detalle |
| :--- | :--- | :--- |
| **Cuenta NetSuite Objetivo** | `4942230-sb1` | Protano's Bakery Sandbox. |
| **Carpeta File Cabinet (.txt)** | ID `1440652` | `SuiteScripts > Flanigans SFTP Invoices`. |
| **Paquete SDF** | `SDF/SFTP_Integration` | 100% validado con 0 errores e importado en la cuenta Sandbox. |
| **Repositorio Git** | `Protanos_Bakery_Reproceso_manual_facturas.git` | Rama: `DEV-1147_reproceso_manual_facturas`. |

---

## 4. Reglas Operativas y de Negocio

1. **Selección Obligatoria:** El campo de fecha no tiene valor predeterminado; el usuario debe seleccionarla en el calendario.
2. **Prevención de Archivos Vacíos:** Si no existen facturas para la fecha y clientes seleccionados, el sistema no transmite archivos y emite una alerta preventiva inmediata.
3. **Control de Concurrencia:** Se bloquea el encolado si ya existe una tarea activa en estado `Pendiente` o `En proceso` para la misma fecha.
4. **Resguardo y Reemplazo:** El archivo plano `.txt` generado se almacena en la carpeta `1440652` del File Cabinet y se deposita en el SFTP con reemplazo seguro por fecha según el estándar de Flanigans.
5. **Notificación y Auditoría:** Se envía correo de confirmación con el archivo `.txt` adjunto y se actualizan en paralelo los campos de cabecera de las facturas vía Map/Reduce con tolerancia a fallos.

---

**© 2026 Efficientix | Confidencial**
