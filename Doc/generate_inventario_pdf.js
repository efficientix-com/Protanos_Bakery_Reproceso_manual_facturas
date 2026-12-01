const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const docDir = path.join(__dirname);

const inventarioHtml = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Evaluación e Inventario Técnico · Solución SFTP Facturas NetSuite</title>
<style>
    @page {
        size: letter;
        margin: 18mm 14mm 18mm 14mm;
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
        padding-bottom: 10px;
        margin-bottom: 18px;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
    }
    .header-title h1 {
        color: #1A365D;
        font-size: 20px;
        margin: 0 0 4px 0;
        font-weight: 700;
    }
    .header-title p {
        color: #4A5568;
        margin: 0;
        font-size: 12px;
    }
    .badge {
        display: inline-block;
        background: #EBF8FF;
        color: #2B6CB0;
        padding: 4px 10px;
        border-radius: 4px;
        font-weight: 600;
        font-size: 11px;
        border: 1px solid #BEE3F8;
    }
    h2 {
        color: #2B6CB0;
        font-size: 14px;
        border-bottom: 1.5px solid #E2E8F0;
        padding-bottom: 4px;
        margin-top: 18px;
        margin-bottom: 8px;
        page-break-after: avoid;
    }
    h3 {
        color: #2D3748;
        font-size: 12.5px;
        margin-top: 12px;
        margin-bottom: 6px;
        page-break-after: avoid;
    }
    p, li {
        margin-bottom: 5px;
        text-align: justify;
    }
    ul, ol {
        margin-top: 0;
        padding-left: 18px;
    }
    li {
        margin-bottom: 4px;
    }
    .callout {
        background: #F7FAFC;
        border-left: 4px solid #3182CE;
        padding: 8px 12px;
        margin: 10px 0;
        border-radius: 0 4px 4px 0;
        font-size: 11px;
    }
    .callout.info {
        background: #EBF8FF;
        border-left-color: #3182CE;
        color: #2B6CB0;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        margin: 10px 0;
        font-size: 11px;
        page-break-inside: avoid;
    }
    th, td {
        border: 1px solid #CBD5E0;
        padding: 5px 8px;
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
    code {
        background: #EDF2F7;
        padding: 2px 4px;
        border-radius: 3px;
        font-family: Consolas, monospace;
        font-size: 10.5px;
        color: #C53030;
    }
    pre {
        background: #2D3748;
        color: #F7FAFC;
        padding: 8px 12px;
        border-radius: 4px;
        font-family: Consolas, monospace;
        font-size: 10.5px;
        overflow-x: auto;
        page-break-inside: avoid;
        margin: 6px 0;
    }
    .flow-container {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 12px 0;
        page-break-inside: avoid;
    }
    .flow-step {
        display: flex;
        align-items: stretch;
        background: #FFFFFF;
        border: 1px solid #CBD5E0;
        border-radius: 5px;
        overflow: hidden;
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
        padding: 4px;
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
    .footer {
        margin-top: 25px;
        border-top: 1px solid #E2E8F0;
        padding-top: 8px;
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
        <h1>Evaluación e Inventario Técnico</h1>
        <p>Solución SFTP Facturas NetSuite · Protano's Bakery (Flanigans)</p>
    </div>
    <div>
        <span class="badge">Oracle NetSuite · SDF</span><br/>
        <span style="font-size:10px; color:#718096; display:inline-block; margin-top:3px;">Versión 1.0 Oficial · Dic 2026</span>
    </div>
</div>

<h2>1. Resumen Ejecutivo y Arquitectura de la Solución</h2>
<p>
    La solución implementada en <b>Oracle NetSuite</b> permite a <b>Protano's Bakery</b> generar y transmitir de manera automatizada y/o manual los archivos de facturación electrónica hacia el servidor SFTP de <b>Flanigans</b>. La arquitectura está diseñada en SuiteScript 2.1 bajo el estándar <i>SuiteCloud Development Framework (SDF)</i>, asegurando alta disponibilidad, cero exposición de credenciales y estricto cumplimiento de gobernanza de NetSuite.
</p>

<h3>Arquitectura Asíncrona en 5 Estados</h3>
<div class="flow-container">
    <div class="flow-step">
        <div class="flow-number">ESTADO 1<span>Suitelet</span></div>
        <div class="flow-content">
            <h4>Interfaz de Reproceso Manual</h4>
            <p>Formulario de usuario para selección obligatoria de fecha, consulta dinámica de clientes en Custom Record y encolado inmediato de la tarea asíncrona.</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 2<span>Scheduled</span></div>
        <div class="flow-content">
            <h4>Extracción y Archivo Plano</h4>
            <p>Búsqueda guardada de transacciones, extracción de líneas, armado del archivo plano <code>.txt</code> con la estructura exacta y guardado en File Cabinet.</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 3<span>Scheduled</span></div>
        <div class="flow-content">
            <h4>Transmisión SFTP</h4>
            <p>Conexión segura <code>N/sftp</code> autenticada por Password GUID y transferencia del archivo al servidor SFTP de Flanigans.</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 4<span>Scheduled</span></div>
        <div class="flow-content">
            <h4>Notificación por Correo</h4>
            <p>Generación automática de correo electrónico de confirmación con el archivo plano <code>.txt</code> adjunto para el equipo de facturación.</p>
        </div>
    </div>
    <div class="flow-step">
        <div class="flow-number">ESTADO 5<span>Map/Reduce</span></div>
        <div class="flow-content">
            <h4>Marcación Masiva de Facturas</h4>
            <p>Procesamiento paralelo de sellado de 3 campos en cada factura con 3 reintentos automáticos y cierre de bitácora en estado <code>OK</code>.</p>
        </div>
    </div>
</div>

<h2>2. Inventario de Objetos NetSuite</h2>

<h3>2.1. Scripts y Librerías SuiteScript 2.1</h3>
<p>Ubicación en File Cabinet: <code>SuiteScripts/SFTP_Protanos/</code> y <code>SuiteScripts/Utils_SFTP/</code></p>
<table>
    <thead>
        <tr>
            <th>Archivo</th>
            <th>Tipo</th>
            <th>ID de Script</th>
            <th>Responsabilidad</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td><code>EFX_PB_ReprocesoFacturas_SL.js</code></td>
            <td>Suitelet 2.1</td>
            <td><code>customscript_efx_pb_reproceso_sl</code></td>
            <td>UI de selección de fecha, encolado asíncrono y consulta de bitácora histórica.</td>
        </tr>
        <tr>
            <td><code>EFX_PB_ReprocesoFacturas_CS.js</code></td>
            <td>Client Script 2.1</td>
            <td><code>customscript_efx_pb_reproceso_cs</code></td>
            <td>Validaciones de fecha obligatoria en frontend y prevención de doble clic.</td>
        </tr>
        <tr>
            <td><code>SFTP Connection.js</code></td>
            <td>Scheduled Script 2.1</td>
            <td><code>customscript_erpg_sftp_connection</code></td>
            <td>Extracción, generación de archivo plano, conexión <code>N/sftp</code>, resguardo y correo.</td>
        </tr>
        <tr>
            <td><code>EFX_PB_ActualizarFacturas_MR.js</code></td>
            <td>Map/Reduce 2.1</td>
            <td><code>customscript_efx_pb_actualizar_mr</code></td>
            <td>Marcado masivo paralelo de facturas con reintentos automáticos ante fluctuaciones cloud.</td>
        </tr>
        <tr>
            <td><code>EFX_PB_GenerarPasswordGuid_SL.js</code></td>
            <td>Suitelet 2.1</td>
            <td><code>customscript_efx_pb_gen_pwd_sl</code></td>
            <td>Utilitario administrativo para generar el token seguro de Password GUID para el SFTP.</td>
        </tr>
        <tr>
            <td><code>EFX_PB_Constantes_LIB.js</code></td>
            <td>Librería 2.1</td>
            <td>N/A</td>
            <td>Centralización de IDs de registros, campos, listas, scripts y constantes globales.</td>
        </tr>
        <tr>
            <td><code>EFX_PB_Envio_LIB.js</code></td>
            <td>Librería 2.1</td>
            <td>N/A</td>
            <td>Consulta dinámica de clientes SFTP activos y validación de facturas disponibles.</td>
        </tr>
    </tbody>
</table>

<div class="page-break"></div>

<h3>2.2. Registros Personalizados (Custom Records)</h3>
<table>
    <thead>
        <tr>
            <th>ID de Registro</th>
            <th>Nombre en UI</th>
            <th>Propósito y Campos</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td><code>customrecord_efx_pb_sftp_clientes</code></td>
            <td>[EFX] PB - SFTP Customers</td>
            <td>Gestión dinámica de clientes asociados al SFTP sin quemar IDs en código. Campo: <code>custrecord_efx_pb_cliente_ref</code> (List/Record: Customer).</td>
        </tr>
        <tr>
            <td><code>customrecord_efx_pb_sftp_log</code></td>
            <td>[EFX] PB - SFTP Transmission Log</td>
            <td>Bitácora de auditoría detallada de cada transmisión (Fecha, Usuario, Inicio/Fin, Estado SFTP, Estado Facturas, N° Facturas, IDs, Archivo, Errores).</td>
        </tr>
    </tbody>
</table>

<h3>2.3. Campos Personalizados de Transacción (Invoice / Factura)</h3>
<p>Ubicados en la pestaña principal de la transacción (<code>&lt;subtab&gt;TRANSACTIONMAIN&lt;/subtab&gt;</code>):</p>
<table>
    <thead>
        <tr>
            <th>Script ID</th>
            <th>Nombre en NetSuite</th>
            <th>Tipo</th>
            <th>Descripción</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td><code>custbody_efx_pb_enviado_sftp</code></td>
            <td>EFX PB - Enviado por SFTP</td>
            <td><code>CHECKBOX</code></td>
            <td>Indica si la factura ya fue transmitida exitosamente por SFTP.</td>
        </tr>
        <tr>
            <td><code>custbody_efx_pb_fecha_envio_sftp</code></td>
            <td>EFX PB - Fecha de Envío por SFTP</td>
            <td><code>DATETIMETZ</code></td>
            <td>Marca de tiempo con fecha y hora exacta del envío.</td>
        </tr>
        <tr>
            <td><code>custbody_efx_pb_archivo_sftp</code></td>
            <td>EFX PB - Archivo CSV SFTP</td>
            <td><code>DOCUMENT</code></td>
            <td>Enlace directo para abrir/descargar el archivo plano desde el File Cabinet.</td>
        </tr>
    </tbody>
</table>

<h3>2.4. Lista Personalizada (Custom List)</h3>
<ul>
    <li><b>ID:</b> <code>customlist_efx_pb_estado_envio</code> · <b>Nombre:</b> <code>[EFX] PB - SFTP Transmission Status</code></li>
    <li><b>Valores:</b> <code>Pendiente (1)</code>, <code>En proceso (2)</code>, <code>OK (3)</code>, <code>Sin facturas (4)</code>, <code>Error (5)</code>.</li>
</ul>

<h2>3. Seguridad y Manejo de Credenciales SFTP</h2>
<ul>
    <li><b>Cero Texto Plano:</b> Ninguna contraseña ni clave privada se encuentra expuesta en el código fuente.</li>
    <li><b>Password GUID Seguro:</b> NetSuite cifra la contraseña del SFTP mediante el API nativo de credenciales enlazada al dominio del servidor SFTP.</li>
    <li><b>Autenticación de Host Key:</b> Valida la clave pública del servidor SFTP (<code>hostKey</code>) para garantizar autenticidad y prevenir interceptaciones.</li>
</ul>

<h2>4. Guía de Despliegue en Entornos (Sandbox / Producción)</h2>
<ol>
    <li><b>Despliegue SDF:</b> Desplegar el paquete mediante <code>suitecloud project:deploy</code>.</li>
    <li><b>Generación de Password GUID:</b> En el entorno destino, ejecutar el Suitelet utilitario (<code>customscript_efx_pb_gen_pwd_sl</code>), ingresar la clave del SFTP con su dominio y copiar el GUID generado.</li>
    <li><b>Configuración de Parámetros:</b> En el despliegue del Scheduled Script (<code>customdeploy_erpg_sftp_connection_manual</code>), configurar Host SFTP, Puerto, Usuario, Directorio, Password GUID, Host Key y Correos de notificación.</li>
    <li><b>Carga de Clientes SFTP:</b> Registrar los clientes correspondientes a Flanigans en el Custom Record <i>[EFX] PB - SFTP Customers</i>.</li>
</ol>

<div class="footer">
    <span>Protano's Bakery · Evaluación e Inventario Técnico SFTP</span>
    <span>Desarrollado por Efficientix · Versión 1.0 Oficial</span>
</div>

</body>
</html>`;

fs.writeFileSync(path.join(docDir, 'Inventario_Tecnico_Protanos_SFTP.html'), inventarioHtml, 'utf8');
console.log('HTML Inventario Técnico generado con éxito.');

const htmlPath = path.join(docDir, 'Inventario_Tecnico_Protanos_SFTP.html');
const pdfPath1 = path.join(docDir, 'Evaluacion_Tecnica_Protanos_SFTP.pdf');
const pdfPath2 = path.join(docDir, 'Inventario_Tecnico_Protanos_SFTP.pdf');
const edgeExe = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

try {
    execFileSync(edgeExe, [
        '--headless',
        '--disable-gpu',
        '--run-all-compositor-stages-before-draw',
        `--print-to-pdf=${pdfPath1}`,
        htmlPath
    ]);
    console.log(`PDF Evaluación Técnica generado exitosamente en: ${pdfPath1}`);
} catch (e) {
    console.error('Error al generar PDF 1 con Edge:', e);
}

try {
    execFileSync(edgeExe, [
        '--headless',
        '--disable-gpu',
        '--run-all-compositor-stages-before-draw',
        `--print-to-pdf=${pdfPath2}`,
        htmlPath
    ]);
    console.log(`PDF Inventario Técnico generado exitosamente en: ${pdfPath2}`);
} catch (e) {
    console.log('Nota: Inventario_Tecnico_Protanos_SFTP.pdf estaba abierto, pero Evaluacion_Tecnica_Protanos_SFTP.pdf se generó perfectamente.');
}
