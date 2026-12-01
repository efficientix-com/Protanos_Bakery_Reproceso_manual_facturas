# Manual de Usuario y Arquitectura · Reproceso Manual y Transmisión SFTP de Facturas
**Cliente:** Protano's Bakery  
**Módulo:** Reproceso Manual y Transmisión SFTP de Facturas (Flanigans)  
**Proveedor:** Efficientix  
**Versión:** 1.0 (Versión Final Oficial)  
**Fecha:** Diciembre 2026  

---

## 1. Introducción y Objetivo del Desarrollo

El presente documento detalla la operación funcional y la arquitectura técnica de la solución **Reproceso Manual y Transmisión SFTP de Facturas**, diseñada e implementada para **Protano's Bakery**.

### Objetivo Principal:
Permitir al equipo de facturación y finanzas seleccionar una fecha específica para generar y transmitir de forma controlada, segura y asíncrona el archivo de facturación electrónica hacia el servidor SFTP de **Flanigans**, sin necesidad de manipular IDs internos de transacciones en NetSuite, con trazabilidad completa en bitácora y actualización automática de las facturas procesadas.

---

## 2. Arquitectura del Desarrollo y Componentes Implementados

La solución fue concebida como un desarrollo integral optimizado para garantizar alta disponibilidad, gobernanza de NetSuite y facilidad operativa. Los componentes creados se detallan a continuación:

### 2.1. Formulario Interactivo de Usuario (Suitelet Script)
* Se construyó una interfaz Suitelet (`EFX_PB_ReprocesoFacturas_SL.js`) asistida por Client Script (`EFX_PB_ReprocesoFacturas_CS.js`).
* Proporciona un entorno visual intuitivo con selección de fecha mediante calendario, validaciones en tiempo real antes del envío, bloqueo contra doble clic y visualización histórica de bitácoras.

### 2.2. Motor de Procesamiento y Transmisión (Scheduled Script)
* Se utilizó la base del script programado original (`SFTP Connection.js`), estructurándolo bajo las mejores prácticas de NetSuite:
  1. **Eliminación de IDs fijos (Hardcoding):** Se removieron los IDs estáticos quemados en el código. La consulta de clientes destino ahora se realiza de forma 100% dinámica contra el nuevo registro personalizado de Clientes SFTP.
  2. **Preservación del núcleo de negocio:**
     * **Búsqueda de facturas:** Misma lógica de filtros por fecha y clientes seleccionados.
     * **Creación de archivo plano:** Generación del archivo `.txt` manteniendo exactamente la misma estructura de cabeceras, líneas y formato requerido por Flanigans.
     * **Almacenamiento en File Cabinet:** Mismo resguardo seguro en la carpeta del File Cabinet (`SuiteScripts > Flanigans SFTP Invoices`).
     * **Conexión SFTP:** Comunicación segura con el servidor SFTP de Flanigans mediante el módulo estándar `N/sftp` y autenticación protegida por Password GUID.
     * **Despacho de Correo:** Envío automático de correo electrónico de notificación con el archivo `.txt` adjunto.
     * **Delegación Asíncrona:** Desacople del marcado de facturas, delegándolo a un script Map/Reduce para no sobrecargar el Scheduled Script.

### 2.3. Marcado Masivo Asíncrono (Map/Reduce Script)
* Script `EFX_PB_ActualizarFacturas_MR.js` que procesa en paralelo la actualización de los 3 campos de cabecera en cada factura procesada, incorporando lógica de hasta 3 reintentos automáticos ante fluctuaciones o reinicios de infraestructura cloud (`SSS_APP_SERVER_RESTART`).

---

## 3. Flujo General y Pipeline de Reproceso

El proceso de reproceso y transmisión automática sigue un pipeline estructurado de 5 estados secuenciales con control de excepciones:

![Pipeline Automático de Reproceso](img/Pipeline_Reproceso_Protanos.png)

```mermaid
flowchart TD
    E1["<b>1. Apertura y Selección</b><br/><i>(Suitelet Script)</i><br/>• Selección obligatoria de fecha<br/>• Consulta de clientes activos"]
    --> E2["<b>2. Búsqueda de Facturas</b><br/><i>(Scheduled Script)</i><br/>• Filtro por fecha y clientes<br/>• 0 IDs fijos"]
    --> D{"¿Existen facturas para la fecha?"}

    D -- "NO" --> ALT["<b>Aviso Preventivo en Pantalla</b><br/>• Notifica 'Sin facturas'<br/>• Previene envíos vacíos"]
    D -- "SÍ" --> E3["<b>3. Generación Archivo Plano</b><br/><i>(Scheduled Script)</i><br/>• Estructura exacta .txt<br/>• Guardado en File Cabinet"]
    --> E4["<b>4. Transmisión SFTP</b><br/><i>(Scheduled Script N/sftp)</i><br/>• Envío seguro con Password GUID<br/>• Bitácora SFTP Status = OK"]
    --> E5["<b>5. Notificación por Correo</b><br/><i>(Scheduled Script N/email)</i><br/>• Email con archivo .txt adjunto<br/>• Respaldo a operaciones"]
    --> E6["<b>6. Marcado en Facturas</b><br/><i>(Map/Reduce Script)</i><br/>• Sello custbody_efx_pb_* en Main<br/>• Reintentos automáticos cloud"]
```

### Detalle de los 5 Estados del Flujo:

1. **Estado 1: El Formulario con las Facturas (Suitelet Script):**
   El usuario ingresa al formulario, selecciona la fecha obligatoria y hace clic en *Send Invoices via SFTP*. El sistema valida parámetros, comprueba existencia de facturas y registra la solicitud en estado `Pendiente`.
2. **Estado 2: Búsqueda de Facturas y Creación de Archivo Plano (Scheduled Script):**
   El script en segundo plano ejecuta la búsqueda guardada con los clientes y fecha especificados, extrae las líneas de transacción y genera el archivo `.txt` almacenándolo en el File Cabinet.
3. **Estado 3: Envío por SFTP (Scheduled Script):**
   Se establece la sesión SFTP segura con Flanigans, transmitiendo el archivo `.txt`. Si la transmisión es exitosa, se actualiza el estado SFTP a `OK` en la bitácora.
4. **Estado 4: Envío de Correo (Scheduled Script):**
   Se envía la notificación por correo electrónico con el resumen de la operación y el archivo plano adjunto para respaldo del equipo de operaciones.
5. **Estado 5: Actualización de Campos en las Facturas (Map/Reduce Script):**
   Se invoca el Map/Reduce para sellar de forma masiva los 3 campos en cada factura procesada y registrar el fin de la ejecución en la bitácora con estado `OK`.

---

## 4. Guía Detallada del Formulario de Reproceso

![Pantalla Principal del Formulario](img/Nuevas%20imágenes/1.%20Pantalla%201%20Formulario.png)

### 4.1. Botones de Acción Superior
* **Send Invoices via SFTP (Enviar Facturas):** Inicia la validación de la fecha seleccionada y dispara el encolado del proceso de transmisión.
* **Refresh Log (Actualizar el proceso y verificar estados):** Recarga la pantalla y refresca la sublista de bitácora para verificar el avance y estados de las tareas sin perder la sesión.
* **View Generated Files (Ir directamente a los archivos):** Abre en una pestaña nueva la carpeta del File Cabinet de NetSuite donde residen los archivos `.txt` generados.

---

### 4.2. Campos del Formulario

| Campo | Tipo | Comportamiento y Propósito |
| :--- | :--- | :--- |
| **Invoice Date to Resend** | Fecha *(Obligatorio)* | Campo sin valor por defecto. El usuario debe seleccionar explícitamente la fecha de las facturas a reprocesar en el calendario interactivo. |
| **Configured Flanigans SFTP Customers** | Selección Múltiple *(Informativo)* | Muestra todos los clientes de Flanigans actualmente activos para transmisión SFTP. Se alimenta en tiempo real desde el Custom Record de Clientes. |

#### Accesos Rápidos para Gestión de Clientes:
Junto al campo de clientes se incluyen dos botones de acceso directo:
* **`⚙ SFTP Customers List`**: Abre la lista completa de clientes SFTP para consultar o inactivar registros.
* **`+ Add Customer`**: Abre directamente la ventana para asociar un nuevo cliente a la transmisión SFTP.

> **Rutas de Navegación en NetSuite para Clientes SFTP:**
> * **Ruta en Español:** *Personalización > Listas, registros y campos > Tipos de registro > [EFX] PB - SFTP Customers > Lista / Nuevo*
> * **Ruta en Inglés:** *Customization > Lists, Records, & Fields > Record Types > [EFX] PB - SFTP Customers > List / New*

---

### 4.3. Sublista de Bitácora (Execution Log)

Ubicada en la parte inferior del formulario, ofrece auditoría completa y en tiempo real de cada transmisión realizada:

![Prueba de Archivos Enviados al SFTP](img/Nuevas%20imágenes/2.%20Prueba%20de%20archivos%20enviados%20al%20SFTP.png)

![Proceso Completado en Bitácora](img/Nuevas%20imágenes/5.%20Proceso%20completado.png)

#### Descripción de Columnas de la Bitácora:
1. **Log ID:** Número identificador correlativo único de la ejecución.
2. **Date:** Fecha de emisión de las facturas reprocesadas.
3. **Mode:** Modo de ejecución (`Manual` o `Scheduled`).
4. **User:** Nombre del usuario que ejecutó la acción.
5. **Start / End:** Fecha y hora exacta de inicio y finalización del proceso.
6. **SFTP Status:** Estado de la conexión y subida al servidor SFTP (`OK`, `Error`, `Sin facturas`).
7. **Invoices Status:** Estado del marcado de facturas en NetSuite (`OK`, `En proceso`, `Error`).
8. **NS Task Status:** Estado de la tarea en la cola del servidor de NetSuite (`COMPLETE`, `PROCESSING`, `FAILED`).
9. **Count:** Cantidad total de facturas agrupadas y transmitidas.
10. **Grouped IDs:** Números de transacción (`TranID` / Factura) incluidos en el lote.
11. **SFTP File:** Enlace directo de descarga del archivo plano `.txt` generado.
12. **Error Detail:** Detalle técnico en caso de presentarse algún error en la conexión o en el marcado.

> **Rutas de Acceso en NetSuite para Bitácora y Archivos:**
> * **Ruta Bitácora (Español):** *Personalización > Listas, registros y campos > Tipos de registro > [EFX] PB - SFTP Transmission Log*
> * **Ruta Bitácora (Inglés):** *Customization > Lists, Records, & Fields > Record Types > [EFX] PB - SFTP Transmission Log*
> * **Ruta File Cabinet:** *Documentos > Archivos > Gabinete de archivos > SuiteScripts > Flanigans SFTP Invoices* (ID Carpeta: `1440652`).

---

## 5. Validaciones y Mensajes Operativos

### 5.1. Alerta cuando No Existen Facturas para la Fecha
Si el usuario selecciona una fecha que no contiene facturas pendientes para los clientes configurados, el sistema previene el envío de archivos vacíos y muestra un mensaje de advertencia inmediato:

![Mensaje de Error Sin Facturas](img/Nuevas%20imágenes/3.%20Mensaje%20de%20Error%20cuando%20no%20hay%20facturas%20en%20el%20día%20escogido.png)

### 5.2. Alerta de Confirmación de Envío
Cuando la fecha seleccionada cuenta con facturas válidas, el sistema solicita confirmación del usuario antes de encolar la tarea, indicando la cantidad de transacciones encontradas:

![Mensaje de Alerta al Enviar](img/Nuevas%20imágenes/4.%20Mensaje%20de%20alerta%20cuando%20se%20ejecuta%20una%20fecha%20que%20tiene%20facturas.png)

### 5.3. Control de Concurrencia
Para evitar colisiones o doble facturación en Flanigans, el sistema rechaza automáticamente una nueva solicitud si ya existe una tarea en estado `Pendiente` o `En proceso` para la misma fecha.

---

## 6. Verificación y Confirmación en Servidor SFTP

El Scheduled Script se conecta al servidor SFTP mediante el módulo estándar `N/sftp`, depositando el archivo con la nomenclatura reglamentaria correspondiente a la fecha:

![Confirmación de Archivo en SFTP](img/Nuevas%20imágenes/6.%20Confirmación%20del%20archivo%20en%20el%20SFTP.png)

---

## 7. Notificación por Correo Electrónico

Al culminar la transmisión exitosa, el sistema despacha un correo de confirmación a los destinatarios operativos, adjuntando el archivo plano `.txt` y detallando el resumen de facturas transmitidas:

![Correo Enviado con Adjunto y Resumen](img/Nuevas%20imágenes/7.%20Correo%20enviado%20con%20adjunto%20archivo%20y%20resumen.png)

---

## 8. Marcación de Campos en las Facturas

Tras completarse el Estado 5 (Map/Reduce), cada factura queda sellada en su sección principal de cabecera (`Main` / `TRANSACTIONMAIN`) con los siguientes campos de auditoría:

* **SFTP Transmitted (`custbody_efx_pb_enviado_sftp`):** Casilla de verificación marcada (`Checked = T`).
* **SFTP Transmission Date (`custbody_efx_pb_fecha_envio_sftp`):** Marca temporal con fecha y hora exacta del envío.
* **SFTP File (`custbody_efx_pb_archivo_sftp`):** Vínculo directo de descarga al archivo `.txt` depositado en el File Cabinet.

---

## 9. Inventario de Objetos NetSuite Creados

| ID de Script / Objeto | Tipo | Nombre / Descripción |
| :--- | :--- | :--- |
| `customscript_efx_pb_reproceso_sl` | Suitelet | *[EFX] PB - Reproceso Facturas SL* (Formulario principal de usuario) |
| `customscript_efx_pb_reproceso_cs` | Client Script | *[EFX] PB - Reproceso Facturas CS* (Validaciones en pantalla) |
| `customscript_erpg_sftp_connection` | Scheduled | *SFTP Connection* (Extracción, archivo plano, SFTP y correo) |
| `customscript_efx_pb_actualizar_mr` | Map/Reduce | *[EFX] PB - Actualización Facturas MR* (Marcado masivo con reintentos) |
| `customscript_efx_pb_gen_pwd_sl` | Suitelet | *[EFX] PB - Generador Password GUID SL* (Utilitario credenciales SFTP) |
| `customrecord_efx_pb_sftp_clientes` | Custom Record | *[EFX] PB - SFTP Customers* (Gestión dinámica de clientes Flanigans) |
| `customrecord_efx_pb_sftp_log` | Custom Record | *[EFX] PB - SFTP Transmission Log* (Bitácora histórica de auditoría) |
| `customlist_efx_pb_estado_envio` | Custom List | *[EFX] PB - SFTP Transmission Status* (Estados de transmisión) |
| `custbody_efx_pb_enviado_sftp` | Custom Field | *SFTP Transmitted* (Campo checkbox en Factura - Main) |
| `custbody_efx_pb_fecha_envio_sftp` | Custom Field | *SFTP Transmission Date* (Campo fecha/hora en Factura - Main) |
| `custbody_efx_pb_archivo_sftp` | Custom Field | *SFTP File* (Campo enlace a archivo en Factura - Main) |
