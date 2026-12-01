# Especificación Técnica de Despliegue y Rutas Oficiales · DEV-1147
**Proyecto:** Protano's Bakery · Reproceso Manual y Transmisión SFTP de Facturas (Flanigans)  
**Ticket:** DEV-1147  
**Destinatario:** Agente Dev Dash / Bitácora Blair  
**Autor:** Efficientix  
**Versión:** 1.0 (Definitiva Oficial)  
**Fecha:** Diciembre 2026  

---

## 1. Aclaración de Rutas en File Cabinet (Sandbox 4942230-sb1)

Para evitar cualquier discrepancia o confusión respecto a entornos de Demo previos, se confirma la estructura de carpetas y archivos en la cuenta **Sandbox `4942230-sb1`**:

### A. Ubicación de Archivos de Scripts (.js)
En el Sandbox `4942230-sb1`, los scripts de desarrollo Efficientix están organizados dentro de la carpeta `/SuiteScripts/SFTP_Protanos/`, mientras que el script programado original permanece en la raíz de `/SuiteScripts/`:

* `/SuiteScripts/SFTP Connection.js` → Scheduled Script (`customscript_erpg_sftp_connection`)
* `/SuiteScripts/SFTP_Protanos/EFX_PB_ReprocesoFacturas_SL.js` → Suitelet Formulario (`customscript_efx_pb_reproceso_sl`)
* `/SuiteScripts/SFTP_Protanos/EFX_PB_ReprocesoFacturas_CS.js` → Client Script (`customscript_efx_pb_reproceso_cs`)
* `/SuiteScripts/SFTP_Protanos/EFX_PB_ActualizarFacturas_MR.js` → Map/Reduce (`customscript_efx_pb_actualizar_mr`)
* `/SuiteScripts/SFTP_Protanos/EFX_PB_GenerarPasswordGuid_SL.js` → Suitelet Utilitario (`customscript_efx_pb_gen_pwd_sl`)

### B. Ubicación de los Archivos Planos (.txt) Generados
Los archivos `.txt` generados y transmitidos por el proceso **NO** van en carpetas de scripts ni en `Protanos_Doc` (carpeta que perteneció a pruebas en Demo).  
La única carpeta autorizada y configurada en el Sandbox es:
* **Ruta en File Cabinet:** `SuiteScripts > Flanigans SFTP Invoices`
* **Folder Internal ID:** `1440652`

---

## 2. Inventario de Scripts y Deployments Oficiales

| Tipo de Script | Script ID | Deployment ID | Ruta en File Cabinet | Estado / Acceso | Función Operativa |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Suitelet** | `customscript_efx_pb_reproceso_sl` | `customdeploy_efx_pb_reproceso_sl` | `/SuiteScripts/SFTP_Protanos/EFX_PB_ReprocesoFacturas_SL.js` | `RELEASED`<br/>*(Roles autorizados)* | Formulario interactivo de usuario, validaciones y encolamiento asíncrono. |
| **Client Script** | `customscript_efx_pb_reproceso_cs` | N/A *(Asociado al Suitelet)* | `/SuiteScripts/SFTP_Protanos/EFX_PB_ReprocesoFacturas_CS.js` | N/A | Validaciones en pantalla, confirmación previa y refresco de bitácora. |
| **Scheduled** | `customscript_erpg_sftp_connection` | `customdeploy_erpg_sftp_connection` | `/SuiteScripts/SFTP Connection.js` | `NOTSCHEDULED`<br/>*(Invocado on-demand / cron)* | Extracción de datos, armado de archivo plano `.txt`, subida SFTP y envío de correo. |
| **Scheduled (Secundario)** | `customscript_erpg_sftp_connection` | `customdeploy_erpg_sftp_connection_manual` | `/SuiteScripts/SFTP Connection.js` | `NOTSCHEDULED` | Deployment alterno para ejecuciones concurrentes o manuales. |
| **Map/Reduce** | `customscript_efx_pb_actualizar_mr` | `customdeploy_efx_pb_actualizar_mr` | `/SuiteScripts/SFTP_Protanos/EFX_PB_ActualizarFacturas_MR.js` | `NOTSCHEDULED`<br/>*(Invocado por Scheduled)* | Marcado masivo asíncrono en facturas con 3 reintentos automáticos. |
| **Suitelet (Utilitario)** | `customscript_efx_pb_gen_pwd_sl` | `customdeploy_efx_pb_gen_pwd_sl` | `/SuiteScripts/SFTP_Protanos/EFX_PB_GenerarPasswordGuid_SL.js` | `RELEASED`<br/>*(Solo Administrador)* | Generador seguro del Password GUID de NetSuite para credenciales SFTP. |

---

## 3. Parámetros de Configuración del Scheduled Script

| ID del Parámetro | Tipo | Etiqueta | Propósito y Configuración |
| :--- | :--- | :--- | :--- |
| `custscript_erpg_sftp_hostname` | `TEXT` | Hostname | Dirección del host del servidor SFTP de Flanigans. |
| `custscript_erpg_sftp_port` | `TEXT` | Port | Puerto de conexión SFTP (Default: `22`). |
| `custscript_erpg_sftp_username` | `TEXT` | Username | Usuario SFTP asignado por Flanigans. |
| `custscript_erpg_sftp_password` | `TEXT` | Password | Password GUID generado nativamente en NetSuite para la clave SFTP. |
| `custscript_erpg_resend_internal_ids` | `TEXT` | Resend Internal IDs | Parámetro dinámico inyectado en tiempo de ejecución por el Suitelet con los datos de fecha/facturas a procesar. |

---

## 4. Estructura de Custom Records, Listas y Campos

### 4.1. Registro de Clientes SFTP (`customrecord_efx_pb_sftp_clientes`)
* **Nombre:** `[EFX] PB - SFTP Customers`
* **Campos Personalizados:**
  * `custrecord_efx_pb_cliente_ref` *(SELECT a Customer `-2`, Obligatorio)*: Cuenta/local del cliente asociado a la transmisión hacia Flanigans.

---

### 4.2. Registro de Bitácora de Transmisión (`customrecord_efx_pb_sftp_log`)
* **Nombre:** `[EFX] PB - SFTP Transmission Logs`
* **Campos Personalizados:**

| Script ID del Campo | Tipo de Dato | Etiqueta | Descripción / Comportamiento |
| :--- | :--- | :--- | :--- |
| `custrecord_efx_pb_log_fecha_solicitada` | `DATE` | Fecha Solicitada | Fecha de emisión de las facturas reprocesadas. |
| `custrecord_efx_pb_log_cliente` | `TEXT` | Cliente ID | Nombres / IDs de clientes incluidos en el lote. |
| `custrecord_efx_pb_log_usuario` | `SELECT` (`-4`) | Usuario Ejecutor | Usuario de NetSuite que ejecutó la solicitud. |
| `custrecord_efx_pb_log_inicio` | `DATETIMETZ` | Fecha/Hora Inicio | Marca de tiempo exacta del inicio del proceso. |
| `custrecord_efx_pb_log_fin` | `DATETIMETZ` | Fecha/Hora Fin | Marca de tiempo exacta de finalización. |
| `custrecord_efx_pb_log_task_id` | `TEXT` | Task ID | ID de la tarea Scheduled encolada en NetSuite. |
| `custrecord_efx_pb_log_estado` | `SELECT` | Estado | Estado de la conexión/subida SFTP (`customlist_efx_pb_estado_envio`). |
| `custrecord_efx_pb_log_num_facturas` | `INTEGER` | Número de Facturas | Cantidad total de facturas incluidas en el archivo `.txt`. |
| `custrecord_efx_pb_log_ids_procesados` | `CLOBTEXT` | IDs de Facturas Procesadas | Lista de números de transacción (`TranID` / Facturas). |
| `custrecord_efx_pb_log_nombre_archivo` | `TEXT` | Nombre de Archivo | Nombre del archivo plano generado. |
| `custrecord_efx_pb_log_archivo` | `DOCUMENT` | Archivo Generado | Enlace de descarga directa al archivo en el File Cabinet. |
| `custrecord_efx_pb_log_modo` | `TEXT` | Modo de Envío | Modalidad de ejecución (`Manual` o `Scheduled`). |
| `custrecord_efx_pb_log_detalle_error` | `CLOBTEXT` | Detalle / Error | Mensaje descriptivo o traza técnica ante fallos. |
| `custrecord_efx_pb_log_estado_facturas` | `SELECT` | Estado Facturas | Estado de la marcación en facturas (`customlist_efx_pb_estado_envio`). |
| `custrecord_efx_pb_log_mr_task_id` | `TEXT` | Map/Reduce Task ID | ID de la tarea Map/Reduce de actualización. |

---

### 4.3. Valores de la Lista Personalizada de Estados (`customlist_efx_pb_estado_envio`)
* **Nombre:** `EFX PB - Estados Envío SFTP`
* **Valores:**
  1. `val_pendiente` → **Pendiente**
  2. `val_en_proceso` → **En proceso**
  3. `val_ok` → **OK**
  4. `val_sin_facturas` → **Sin facturas**
  5. `val_error` → **Error**

---

### 4.4. Campos de Cabecera en Factura (Subtab `TRANSACTIONMAIN`)
* `custbody_efx_pb_enviado_sftp` *(CHECKBOX)*: **SFTP Transmitted** (Marcado en `T`).
* `custbody_efx_pb_fecha_envio_sftp` *(DATETIMETZ)*: **SFTP Transmission Date** (Fecha y hora exacta).
* `custbody_efx_pb_archivo_sftp` *(DOCUMENT/URL)*: **SFTP File** (Enlace directo al archivo resguardado).

---

## 5. Entorno de Despliegue y Verificación

* **Cuenta NetSuite:** `4942230-sb1` (Protano's Bakery Sandbox).
* **Carpeta File Cabinet (.txt):** Carpeta ID `1440652` (`SuiteScripts > Flanigans SFTP Invoices`).
* **Estado SDF:** Paquete `SDF/SFTP_Integration` validado con 0 errores e importado en la cuenta Sandbox.
