# Bitácora de Desarrollo - Reproceso Manual de Envío de Facturas por SFTP
**Cliente:** Protano's Bakery  
**Desarrollador:** Fabián Charris (Efficientix)  
**Ruta del Proyecto:** `D:\Efficientix\Desarrollo SFTP\SDF\SFTP_Integration`  
**Cuenta NetSuite Dev:** `TD2914157` (Efficientix Dev - SuiteTax)  
**Tarea ClickUp:** [DEV-1147](https://app.clickup.com/t/1k5qhvy9h2h)  
**Repositorio GitHub:** `https://github.com/efficientix-com/Protanos_Bakery_Reproceso_manual_facturas.git`  
**Última Actualización:** 2026-11-26 (Cierre de fase de desarrollo, PDFs generados y sincronización con ClickUp)

---

## 📌 1. Arquitectura y Puntos Clave a Tener en Cuenta

> ⚠️ **Credenciales de SFTP Productivo (Flanigans / Net-Chef):**  
> - **Servidor / Host:** `sftp.net-chef.com`  
> - **Usuario:** `GoUrJUSs`  
> - **Password GUID:** `283dfa35409848549f5593364c9e1f34`  
> - **Puerto:** `22`  
> - **Directorio Remoto:** `/inbound`  
> - **Host Key Type:** `ecdsa`  
> - **Host Key Base64:** `sftp.net-chef.com ecdsa-sha2-nistp384 AAAAE2VjZHNhLXNoYTItbmlzdHAzODQAAAAIbmlzdHAzODQAAABhBP06Ry+BsCkmmX1fwJmBOAjzsvfpQqnBUKeo07QhmsVqsUAczvVd+NfZq7VxzcllI4UZcxEYjnXttqzeqYuwjoNmNYE3aBFJfrFdTl0lwt6YRTsbCyWPc5WdyH1faF2WtQ==`  
> *(Nota: El Host Key ya se encuentra incorporado en el script/constantes).*

> ⚠️ **Importante para el Pase a Producción:**  
> En la cuenta de producción del cliente Protano's Bakery **ya existe un Scheduled Script productivo**. En este ambiente de desarrollo creamos `EFX_PB_ReprocesoFacturas_SS.js` como desarrollo/simulación del componente asíncrono para validar de punta a punta la generación del CSV (H/D), la conexión `N/sftp`, la marcación de los 3 campos en factura, el respaldo en File Cabinet y la notificación por correo.  
> Cuando el cliente entregue el acceso a su cuenta Sandbox/Producción, se ajustarán los IDs de parámetros, rutas remotas finales y compatibilidad con el script existente.

### Componentes Desarrollados:
1. **Suitelet UI (`EFX_PB_ReprocesoFacturas_SL.js`) + Client Script (`EFX_PB_ReprocesoFacturas_CS.js`):**
   - Interfaz con selección de fecha y cliente (`3375` por defecto).
   - Consulta facturas y valida control de concurrencia.
   - Crea el registro de bitácora (`customrecord_efx_pb_sftp_log`) en estado Pendiente.
   - **Encola el Scheduled Script enviándole únicamente los IDs de las facturas (`custscript_efx_pb_ids`)**.
   - Muestra tabla de auditoría con consulta en vivo de `task.checkStatus` ("Estado Tarea NS").

2. **Scheduled Script (`EFX_PB_ReprocesoFacturas_SS.js`):**
   - Soporta ejecución manual on-demand y ejecución automática por cron (calcula ayer si no recibe fecha).
   - Extrae líneas de detalle (`buscarFacturas`).
   - Construye archivo CSV con cabeceras `H` y líneas de detalle `D`.
   - Transmite por SFTP (`N/sftp`) con `replaceExisting: true`.
   - **Marca los 3 campos en cada Factura:**
     - `custbody_efx_pb_enviado_sftp` = `T`
     - `custbody_efx_pb_fecha_envio_sftp` = Timestamp actual
     - `custbody_efx_pb_archivo_sftp` = Enlace al archivo CSV en File Cabinet.
   - Actualiza la bitácora a `OK` / `Error`.
   - Envía correo de resumen con CSV adjunto.

3. **Librerías de Soporte:**
   - `EFX_PB_Constantes_LIB.js`: Constantes de registros, campos, listas y scripts.
   - `EFX_PB_Envio_LIB.js`: Búsqueda, generación de CSV, marcado y correo resumen.
   - `EFX_PB_Transporte_LIB.js`: Respaldo en File Cabinet (`Protanos_Doc`) y adaptador SFTP.

---

## 🏷️ 2. Entregables y Documentación Generada

| Documento | Formato | Ubicación |
|---|---|---|
| **Manual de Usuario** | PDF | `Doc/Manual_de_Usuario_Protanos_SFTP.pdf` |
| **Manual de Usuario** | Markdown / HTML | `Doc/Manual_de_Usuario_Protanos_SFTP.md` / `.html` |
| **Inventario Técnico y Despliegue** | PDF | `Doc/Inventario_Tecnico_Protanos_SFTP.pdf` |
| **Inventario Técnico y Despliegue** | Markdown | `Doc/Inventario_Tecnico_Protanos_SFTP.md` |
| **Respaldo de Seguridad Código** | Carpeta Backup | `Backup/Backup_20261126_SFTP_Working/` |
| **Herramienta Técnica Credenciales** | Carpeta Tools | `Tools/Credenciales_SFTP/` |

---

## 🚀 3. Estado de Tareas

- [x] Conexión SFTP y subida real de archivo probada exitosamente (`sftpcloud.io`).
- [x] Desacople asíncrono Suitelet ➔ Scheduled Script mediante pase de IDs.
- [x] Construcción de CSV (H/D) conforme a especificación.
- [x] Creación y despliegue del 3er campo de factura (`custbody_efx_pb_archivo_sftp`).
- [x] Bitácora histórica con consulta en tiempo real de `task.checkStatus`.
- [x] Paquete SDF limpio y validado (`71/71 pasos exitosos`).
- [x] Repositorio Git vinculado a GitHub (`main`, `Dev`, `DEV-1147_reproceso_manual_facturas`).
- [x] Manual de usuario e inventario técnico compilados en PDF.
- [x] Reporte de avance publicado en ClickUp (`DEV-1147`).
- [ ] **Pendiente (Al recibir cuenta del cliente):**
  - Ajustar parámetros definitivos (Host, Puerto, Usuario, Host Key, Directorio SFTP de Flanigans).
  - Validar compatibilidad/alineación con el Scheduled Script productivo preexistente de Protano's Bakery.
  - Ejecutar despliegue SDF y pruebas UAT en Sandbox/Producción del cliente.
