const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const docDir = path.join(__dirname);
const imgDir = path.join(docDir, 'img');
const nuevasImgDir = path.join(imgDir, 'Nuevas imágenes');

// Helper to base64 encode images
function getImageBase64(fullPath) {
    if (!fs.existsSync(fullPath)) {
        console.warn('Image not found:', fullPath);
        return '';
    }
    const ext = path.extname(fullPath).replace('.', '').toLowerCase();
    const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
    const data = fs.readFileSync(fullPath);
    return `data:${mime};base64,${data.toString('base64')}`;
}

const imgDiagrama = getImageBase64(path.join(imgDir, 'Pipeline_Reproceso_Protanos.png'));
const imgPantalla1 = getImageBase64(path.join(nuevasImgDir, '1. Pantalla 1 Formulario.png'));
const imgPruebaEnvios = getImageBase64(path.join(nuevasImgDir, '2. Prueba de archivos enviados al SFTP.png'));
const imgErrorSinFacturas = getImageBase64(path.join(nuevasImgDir, '3. Mensaje de Error cuando no hay facturas en el día escogido.png'));
const imgAlertaConFacturas = getImageBase64(path.join(nuevasImgDir, '4. Mensaje de alerta cuando se ejecuta una fecha que tiene facturas.png'));
const imgProcesoCompletado = getImageBase64(path.join(nuevasImgDir, '5. Proceso completado.png'));
const imgConfirmacionSFTP = getImageBase64(path.join(nuevasImgDir, '6. Confirmación del archivo en el SFTP.png'));
const imgCorreoResumen = getImageBase64(path.join(nuevasImgDir, '7. Correo enviado con adjunto archivo y resumen.png'));

const manualHtml = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Manual de Usuario y Arquitectura - Reproceso Manual SFTP Protano's Bakery</title>
<style>
    @page {
        size: letter;
        margin: 16mm 14mm 16mm 14mm;
        @bottom-right {
            content: "Página " counter(page);
        }
    }
    body {
        font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
        color: #2D3748;
        line-height: 1.45;
        font-size: 11.5px;
        margin: 0;
        padding: 0;
    }
    .header {
        border-bottom: 3px solid #1A365D;
        padding-bottom: 8px;
        margin-bottom: 16px;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
    }
    .header-title h1 {
        color: #1A365D;
        font-size: 20px;
        margin: 0 0 3px 0;
        font-weight: 700;
    }
    .header-title p {
        color: #4A5568;
        margin: 0;
        font-size: 12px;
    }
    .header-badge {
        text-align: right;
        font-size: 10.5px;
        color: #718096;
    }
    .badge {
        display: inline-block;
        background: #EBF8FF;
        color: #2B6CB0;
        padding: 3px 8px;
        border-radius: 4px;
        font-weight: 600;
        font-size: 11px;
        border: 1px solid #BEE3F8;
    }
    h2 {
        color: #2B6CB0;
        font-size: 14.5px;
        border-bottom: 1.5px solid #E2E8F0;
        padding-bottom: 3px;
        margin-top: 18px;
        margin-bottom: 8px;
        page-break-after: avoid;
    }
    h3 {
        color: #2D3748;
        font-size: 12.5px;
        margin-top: 12px;
        margin-bottom: 5px;
        page-break-after: avoid;
    }
    p, li {
        margin-bottom: 5px;
        text-align: justify;
    }
    ul, ol {
        margin-top: 0;
        padding-left: 16px;
    }
    li {
        margin-bottom: 3px;
    }
    .callout {
        background: #F7FAFC;
        border-left: 4px solid #3182CE;
        padding: 7px 10px;
        margin: 8px 0;
        border-radius: 0 4px 4px 0;
        font-size: 11px;
    }
    .callout.warning {
        background: #FFF5F5;
        border-left-color: #E53E3E;
        color: #9B2C2C;
    }
    .callout.success {
        background: #F0FFF4;
        border-left-color: #38A169;
        color: #22543D;
    }
    .callout.info {
        background: #EBF8FF;
        border-left-color: #3182CE;
        color: #2B6CB0;
    }
    .img-card {
        margin: 8px 0;
        text-align: center;
        page-break-inside: avoid;
    }
    .img-card img {
        max-width: 96%;
        height: auto;
        border-radius: 4px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.12);
        border: 1px solid #CBD5E0;
    }
    .img-caption {
        font-size: 10px;
        color: #718096;
        margin-top: 3px;
        font-style: italic;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        margin: 8px 0;
        font-size: 11px;
        page-break-inside: avoid;
    }
    th, td {
        border: 1px solid #CBD5E0;
        padding: 4px 7px;
        text-align: left;
    }
    th {
        background-color: #EDF2F7;
        color: #2D3748;
        font-weight: 600;
    }
    tr:nth-child(even) {
        background-color: #F7FAFC;
    }
    .flow-container {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 10px 0;
        page-break-inside: avoid;
    }
    .flow-step {
        display: flex;
        align-items: stretch;
        background: #FFFFFF;
        border: 1px solid #CBD5E0;
        border-radius: 5px;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(0,0,0,0.04);
    }
    .flow-number {
        background: #2B6CB0;
        color: #FFFFFF;
        font-weight: 700;
        font-size: 12px;
        width: 75px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        text-align: center;
        padding: 5px;
    }
    .flow-number span {
        font-size: 8.5px;
        font-weight: normal;
        opacity: 0.9;
    }
    .flow-content {
        padding: 6px 10px;
        flex: 1;
    }
    .flow-content h4 {
        margin: 0 0 2px 0;
        font-size: 12px;
        color: #1A365D;
    }
    .flow-content p {
        margin: 0;
        font-size: 10.5px;
        color: #4A5568;
    }
    .route-box {
        background: #F8FAFC;
        border: 1px dashed #94A3B8;
        border-radius: 4px;
        padding: 5px 8px;
        margin: 5px 0;
        font-size: 10.5px;
        color: #334155;
    }
    .route-box b {
        color: #0F172A;
    }
    .footer {
        margin-top: 20px;
        border-top: 1px solid #E2E8F0;
        padding-top: 6px;
        font-size: 10px;
        color: #A0AEC0;
        display: flex;
        justify-content: space-between;
    }
    .page-break {
        page-break-before: always;
    }
</style>
</head>
<body>

<div class="header">
    <div class="header-title">
        <h1>Manual de Usuario y Arquitectura</h1>
        <p>Reproceso Manual y Transmisión SFTP de Facturas (Flanigans)</p>
    </div>
    <div class="header-badge">
        <span class="badge">Protano's Bakery</span><br/>
        <span style="font-size:9.5px; color:#718096; display:inline-block; margin-top:3px;">Oracle NetSuite · Versión 1.0 Oficial</span>
    </div>
</div>

<h2>1. Introducción y Objetivo del Desarrollo</h2>
<p>El presente manual describe la operación funcional y la arquitectura técnica de la solución <b>Reproceso Manual y Transmisión SFTP de Facturas</b>, implementada para el equipo de Facturación y Finanzas de <b>Protano's Bakery</b>.</p>
<p><b>Objetivo:</b> Proveer una interfaz autónoma y segura para seleccionar cualquier fecha de facturación y regenerar/transmitir de forma controlada el archivo de facturación electrónica hacia el servidor SFTP de <b>Flanigans</b>, sin manipulación de IDs internos de transacciones, con auditoría integral en bitácora y actualización automática de facturas.</p>

<h2>2. Arquitectura del Desarrollo y Componentes Implementados</h2>
<p>La solución fue concebida como un desarrollo inicial optimizado para garantizar alta disponibilidad y total gobernanza en NetSuite:</p>
<ul>
    <li><b>Formulario Suitelet Interactivo (<code>EFX_PB_ReprocesoFacturas_SL.js</code> + <code>CS.js</code>):</b> Interfaz visual de usuario con selección de fecha por calendario, validaciones inmediatas, bloqueo contra doble clic y recarga de bitácoras.</li>
    <li><b>Motor de Procesamiento y Transmisión (<code>SFTP Connection.js</code>):</b>
        <ul>
            <li><b>Eliminación de IDs fijos (Hardcoding):</b> Se retiraron los IDs estáticos quemados en el código; la consulta de clientes se realiza de forma 100% dinámica desde el Custom Record de Clientes SFTP.</li>
            <li><b>Preservación del núcleo de negocio:</b> Búsqueda idéntica de transacciones, misma estructura del archivo plano <code>.txt</code>, mismo resguardo en el File Cabinet de NetSuite y conexión segura con el servidor SFTP de Flanigans mediante autenticación por Password GUID.</li>
            <li><b>Notificación por correo:</b> Despacho automático de email con el archivo plano <code>.txt</code> adjunto.</li>
        </ul>
    </li>
    <li><b>Marcación Masiva Asíncrona (<code>EFX_PB_ActualizarFacturas_MR.js</code>):</b> Script Map/Reduce que actualiza de manera paralela los campos en las facturas con lógica de hasta 3 reintentos automáticos ante reinicios o fluctuaciones cloud (<code>SSS_APP_SERVER_RESTART</code>).</li>
</ul>

<h2>3. Flujo General y Diagrama de Pipeline de Reproceso</h2>
<p>El ciclo de transmisión y actualización se ejecuta mediante el siguiente pipeline automático estructurado:</p>

<div class="img-card">
    <img src="${imgDiagrama}" alt="Pipeline Automático de Reproceso" />
    <div class="img-caption">Diagrama de Flujo: Pipeline Automático de Reproceso de Facturas SFTP.</div>
</div>

<div class="flow-container">
    <div class="flow-step">
        <div class="flow-number">ESTADO 1<span>Suitelet</span></div>
        <div class="flow-content">
            <h4>El Formulario con las Facturas</h4>
            <p>El usuario selecciona la fecha y hace clic en <i>Send Invoices via SFTP</i>. El Suitelet valida facturas, registra el Log en estado <code>Pendiente</code> y encola la tarea en segundo plano liberando la pantalla al instante.</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 2<span>Scheduled</span></div>
        <div class="flow-content">
            <h4>Búsqueda de Facturas y Creación de Archivo Plano</h4>
            <p>El Scheduled Script ejecuta la búsqueda guardada para los clientes SFTP activos y la fecha solicitada, compila las líneas y genera el archivo plano <code>.txt</code> guardándolo en el File Cabinet (Carpeta ID <code>1440652</code>).</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 3<span>Scheduled</span></div>
        <div class="flow-content">
            <h4>Envío por SFTP</h4>
            <p>Establece conexión segura mediante <code>N/sftp</code> con el servidor de Flanigans autenticado por Password GUID y transfiere el archivo <code>.txt</code>. Actualiza el estado SFTP a <code>OK</code> en la bitácora.</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 4<span>Scheduled</span></div>
        <div class="flow-content">
            <h4>Envío de Correo Electrónico</h4>
            <p>Envía automáticamente el correo de notificación a los destinatarios configurados, adjuntando el archivo plano <code>.txt</code> transmitido como respaldo para el equipo de operaciones.</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 5<span>Map/Reduce</span></div>
        <div class="flow-content">
            <h4>Actualización de Campos en las Facturas</h4>
            <p>El Map/Reduce procesa en paralelo las facturas, sellando <code>Enviado SFTP</code>, <code>Fecha Envío</code> y <code>Archivo SFTP</code>. Concluye actualizando el estado de facturas a <code>OK</code> en el registro de Bitácora.</p>
        </div>
    </div>
</div>

<div class="page-break"></div>

<h2>4. Guía Detallada del Formulario de Reproceso</h2>

<div class="img-card">
    <img src="${imgPantalla1}" alt="Formulario Suitelet" />
    <div class="img-caption">Figura 1: Pantalla principal del Formulario de Reproceso Manual SFTP en NetSuite.</div>
</div>

<h3>4.1. Botones de Acción Superior</h3>
<ul>
    <li><b>Send Invoices via SFTP (Enviar facturas):</b> Valida la fecha, confirma la existencia de transacciones y encola la ejecución de transmisión.</li>
    <li><b>Refresh Log (Actualizar el proceso y verificar estados):</b> Recarga la página y refresca en tiempo real la sublista de auditoría sin perder la sesión.</li>
    <li><b>View Generated Files (Ir directamente a los archivos):</b> Abre en una nueva pestaña la carpeta del File Cabinet donde se resguardan todos los archivos <code>.txt</code> transmitidos.</li>
</ul>

<h3>4.2. Campos del Formulario</h3>
<ul>
    <li><b>Invoice Date to Resend (Campo de fecha a procesar):</b> Campo obligatorio sin valor por defecto. El usuario debe indicar la fecha exacta en el calendario.</li>
    <li><b>Configured Flanigans SFTP Customers (Campo de clientes de Flanigans):</b> Muestra en modo solo lectura todos los clientes asociados actualmente al flujo SFTP. Se alimenta en tiempo real desde el Custom Record de clientes.</li>
</ul>

<div class="callout info">
    <b>Accesos Rápidos de Gestión de Clientes:</b> Junto al campo de clientes se disponen dos botones:
    <ul>
        <li><code>⚙ SFTP Customers List</code>: Abre la lista general de clientes para consultar o inactivar registros.</li>
        <li><code>+ Add Customer</code>: Abre el formulario directo para asociar un nuevo cliente a la transmisión SFTP.</li>
    </ul>
    <div class="route-box">
        <b>Ruta de Menú en NetSuite para Clientes SFTP:</b><br/>
        • <b>Español:</b> <i>Personalización > Listas, registros y campos > Tipos de registro > [EFX] PB - SFTP Customers > Lista / Nuevo</i><br/>
        • <b>Inglés:</b> <i>Customization > Lists, Records, & Fields > Record Types > [EFX] PB - SFTP Customers > List / New</i>
    </div>
</div>

<h3>4.3. Sublista de Bitácora (Execution Log)</h3>
<p>Permite auditar el estado y resultado de cada transmisión realizada en tiempo real:</p>

<div class="img-card">
    <img src="${imgPruebaEnvios}" alt="Bitácora de Ejecución" />
    <div class="img-caption">Figura 2: Registro histórico de ejecuciones y trazabilidad de archivos enviados al SFTP.</div>
</div>

<div class="img-card">
    <img src="${imgProcesoCompletado}" alt="Proceso Completado" />
    <div class="img-caption">Figura 3: Proceso completado exitosamente con estados SFTP (OK), Facturas (OK) y Tarea NS (COMPLETE).</div>
</div>

<table>
    <thead>
        <tr>
            <th>Columna</th>
            <th>Descripción</th>
        </tr>
    </thead>
    <tbody>
        <tr><td><b>Log ID</b></td><td>Identificador correlativo único de la bitácora.</td></tr>
        <tr><td><b>Date</b></td><td>Fecha de las facturas procesadas.</td></tr>
        <tr><td><b>Mode</b></td><td>Modo de ejecución (<code>Manual</code> o <code>Scheduled</code>).</td></tr>
        <tr><td><b>User</b></td><td>Nombre del colaborador que inició el proceso.</td></tr>
        <tr><td><b>Start / End</b></td><td>Marcas de tiempo exactas de inicio y conclusión.</td></tr>
        <tr><td><b>SFTP Status</b></td><td>Estado de la subida al servidor SFTP (<code>OK</code>, <code>Error</code>, <code>Sin facturas</code>).</td></tr>
        <tr><td><b>Invoices Status</b></td><td>Estado del marcado de transacciones en NetSuite (<code>OK</code>, <code>En proceso</code>, <code>Error</code>).</td></tr>
        <tr><td><b>NS Task Status</b></td><td>Estado de la tarea interna de NetSuite (<code>COMPLETE</code>, <code>PROCESSING</code>, <code>FAILED</code>).</td></tr>
        <tr><td><b>Count</b></td><td>Cantidad de facturas incluidas en el archivo transmitido.</td></tr>
        <tr><td><b>Grouped IDs</b></td><td>Números de transacción (TranID / Facturas) procesadas.</td></tr>
        <tr><td><b>SFTP File</b></td><td>Enlace de descarga directa del archivo plano <code>.txt</code> generado.</td></tr>
        <tr><td><b>Error Detail</b></td><td>Mensaje técnico descriptivo en caso de incidencias.</td></tr>
    </tbody>
</table>

<div class="route-box">
    <b>Rutas de Acceso en NetSuite para Bitácora y Archivos:</b><br/>
    • <b>Bitácora (Español):</b> <i>Personalización > Listas, registros y campos > Tipos de registro > [EFX] PB - SFTP Transmission Log</i><br/>
    • <b>Bitácora (Inglés):</b> <i>Customization > Lists, Records, & Fields > Record Types > [EFX] PB - SFTP Transmission Log</i><br/>
    • <b>File Cabinet:</b> <i>Documentos > Archivos > Gabinete de archivos > SuiteScripts > Flanigans SFTP Invoices</i> (ID Carpeta: <code>1440652</code>)
</div>

<div class="page-break"></div>

<h2>5. Validaciones y Mensajes Operativos</h2>

<h3>5.1. Alerta cuando No Existen Facturas para la Fecha</h3>
<p>Si la búsqueda no arroja facturas para la fecha y clientes seleccionados, el sistema previene el envío de archivos vacíos y muestra un mensaje de advertencia inmediato en pantalla:</p>

<div class="img-card">
    <img src="${imgErrorSinFacturas}" alt="Validación Sin Facturas" />
    <div class="img-caption">Figura 4: Alerta preventiva en pantalla cuando no se encuentran facturas para la fecha seleccionada.</div>
</div>

<h3>5.2. Alerta de Confirmación de Envío</h3>
<p>Cuando la fecha seleccionada cuenta con facturas válidas, el sistema solicita confirmación del usuario antes de encolar la tarea, indicando la cantidad de facturas encontradas:</p>

<div class="img-card">
    <img src="${imgAlertaConFacturas}" alt="Confirmación de Envío" />
    <div class="img-caption">Figura 5: Ventana de confirmación previa a la ejecución con el conteo de facturas detectadas.</div>
</div>

<h3>5.3. Control de Concurrencia</h3>
<p>Para evitar transmisiones duplicadas a Flanigans, el sistema rechaza automáticamente una nueva solicitud si ya existe una tarea activa en estado <i>Pendiente</i> o <i>En proceso</i> para la misma fecha.</p>

<h2>6. Verificación y Confirmación en Servidor SFTP</h2>
<p>El Scheduled Script se conecta al servidor SFTP mediante el módulo estándar <code>N/sftp</code>, depositando el archivo plano <code>.txt</code> correspondiente a la fecha:</p>

<div class="img-card">
    <img src="${imgConfirmacionSFTP}" alt="Confirmación en SFTP" />
    <div class="img-caption">Figura 6: Confirmación del depósito del archivo plano en el servidor SFTP de destino.</div>
</div>

<h2>7. Notificación por Correo Electrónico</h2>
<p>Tras culminar la transmisión exitosa, se despacha automáticamente un correo electrónico de confirmación con el archivo plano <code>.txt</code> adjunto y el resumen de transacciones:</p>

<div class="img-card">
    <img src="${imgCorreoResumen}" alt="Correo con Archivo Adjunto" />
    <div class="img-caption">Figura 7: Notificación de correo recibida con el archivo plano .txt adjunto y detalle del lote.</div>
</div>

<h2>8. Marcación de Campos en las Facturas</h2>
<p>Cada factura procesada queda sellada en su sección principal de cabecera (<code>Main</code> / <code>TRANSACTIONMAIN</code>) con los siguientes campos de auditoría:</p>
<ul>
    <li><b>SFTP Transmitted (<code>custbody_efx_pb_enviado_sftp</code>):</b> Casilla de verificación marcada en <code>T</code> (Verdadero).</li>
    <li><b>SFTP Transmission Date (<code>custbody_efx_pb_fecha_envio_sftp</code>):</b> Fecha y hora exacta de la transmisión.</li>
    <li><b>SFTP File (<code>custbody_efx_pb_archivo_sftp</code>):</b> Enlace directo al archivo <code>.txt</code> en el File Cabinet.</li>
</ul>

<h2>9. Inventario de Componentes y Objetos NetSuite</h2>
<table>
    <thead>
        <tr>
            <th>ID del Objeto / Script</th>
            <th>Tipo</th>
            <th>Nombre y Función</th>
        </tr>
    </thead>
    <tbody>
        <tr><td><code>customscript_efx_pb_reproceso_sl</code></td><td>Suitelet</td><td>[EFX] PB - Reproceso Facturas SL (Interfaz de usuario)</td></tr>
        <tr><td><code>customscript_efx_pb_reproceso_cs</code></td><td>Client Script</td><td>[EFX] PB - Reproceso Facturas CS (Validaciones en pantalla)</td></tr>
        <tr><td><code>customscript_erpg_sftp_connection</code></td><td>Scheduled</td><td>SFTP Connection (Extracción, archivo plano, SFTP y correo)</td></tr>
        <tr><td><code>customscript_efx_pb_actualizar_mr</code></td><td>Map/Reduce</td><td>[EFX] PB - Actualización Facturas MR (Marcado masivo con reintentos)</td></tr>
        <tr><td><code>customscript_efx_pb_gen_pwd_sl</code></td><td>Suitelet</td><td>[EFX] PB - Generador Password GUID SL (Utilitario credenciales SFTP)</td></tr>
        <tr><td><code>customrecord_efx_pb_sftp_clientes</code></td><td>Custom Record</td><td>[EFX] PB - SFTP Customers (Gestión dinámica de clientes)</td></tr>
        <tr><td><code>customrecord_efx_pb_sftp_log</code></td><td>Custom Record</td><td>[EFX] PB - SFTP Transmission Log (Bitácora de auditoría)</td></tr>
        <tr><td><code>customlist_efx_pb_estado_envio</code></td><td>Custom List</td><td>[EFX] PB - SFTP Transmission Status (Estados de transmisión)</td></tr>
        <tr><td><code>custbody_efx_pb_enviado_sftp</code></td><td>Custom Field</td><td>SFTP Transmitted (Checkbox en Factura - Main)</td></tr>
        <tr><td><code>custbody_efx_pb_fecha_envio_sftp</code></td><td>Custom Field</td><td>SFTP Transmission Date (Fecha/Hora en Factura - Main)</td></tr>
        <tr><td><code>custbody_efx_pb_archivo_sftp</code></td><td>Custom Field</td><td>SFTP File (Enlace a archivo en Factura - Main)</td></tr>
    </tbody>
</table>

<div class="footer">
    <span>Protano's Bakery · Reproceso Manual SFTP de Facturas</span>
    <span>Desarrollado por Efficientix · Versión 1.0 Oficial</span>
</div>

</body>
</html>`;

fs.writeFileSync(path.join(docDir, 'Manual_de_Usuario_Protanos_SFTP.html'), manualHtml, 'utf8');
console.log('HTML Manual de Usuario generado con éxito.');

// Run Edge headless to render PDF
const htmlPath = path.join(docDir, 'Manual_de_Usuario_Protanos_SFTP.html');
const pdfPathFinal = path.join(docDir, 'Manual_de_Usuario_Protanos_SFTP_Final.pdf');
const pdfPath = path.join(docDir, 'Manual_de_Usuario_Protanos_SFTP.pdf');

const edgeExe = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

try {
    execFileSync(edgeExe, [
        '--headless',
        '--disable-gpu',
        '--run-all-compositor-stages-before-draw',
        `--print-to-pdf=${pdfPathFinal}`,
        htmlPath
    ]);
    console.log(`PDF generado exitosamente en: ${pdfPathFinal}`);
    try {
        fs.copyFileSync(pdfPathFinal, pdfPath);
        console.log(`PDF copiado exitosamente a: ${pdfPath}`);
    } catch (copyErr) {
        console.warn(`Aviso: ${pdfPath} está abierto en otro programa, el archivo actualizado es ${pdfPathFinal}`);
    }
} catch (e) {
    console.error('Error al generar PDF con Edge:', e);
}
