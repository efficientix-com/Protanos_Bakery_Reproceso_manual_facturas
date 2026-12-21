const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const docDir = path.join(__dirname);
const imgDir = path.join(docDir, 'img');

// Create a rich, ultra-modern HTML for the diagram
const diagramHtml = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
    * { box-sizing: border-box; }
    body {
        margin: 0;
        padding: 24px;
        background: #F8FAFC;
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        display: flex;
        justify-content: center;
        align-items: center;
        width: 1200px;
        min-height: 580px;
    }
    .diagram-card {
        background: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 16px;
        padding: 28px 32px;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01);
        width: 100%;
        position: relative;
    }
    .diagram-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 2px solid #EDF2F7;
        padding-bottom: 16px;
        margin-bottom: 28px;
    }
    .title-area h2 {
        margin: 0;
        font-size: 22px;
        color: #1A365D;
        font-weight: 700;
        letter-spacing: -0.5px;
    }
    .title-area p {
        margin: 4px 0 0 0;
        font-size: 13px;
        color: #64748B;
    }
    .badge-tag {
        background: #EBF8FF;
        color: #2B6CB0;
        border: 1px solid #BEE3F8;
        padding: 6px 14px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
    }
    
    .pipeline-grid {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 14px;
        position: relative;
    }

    .node {
        background: #FFFFFF;
        border: 1.5px solid #CBD5E1;
        border-radius: 12px;
        padding: 16px 14px;
        display: flex;
        flex-direction: column;
        position: relative;
        box-shadow: 0 2px 5px rgba(0,0,0,0.03);
        transition: all 0.2s ease;
    }
    
    .node.primary {
        border-color: #2B6CB0;
        background: linear-gradient(180deg, #FFFFFF 0%, #F0F7FF 100%);
    }

    .node.warning {
        border-color: #DD6B20;
        background: linear-gradient(180deg, #FFFFFF 0%, #FFFAF0 100%);
    }

    .node.success {
        border-color: #2F855A;
        background: linear-gradient(180deg, #FFFFFF 0%, #F0FFF4 100%);
    }

    .node-num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        background: #2B6CB0;
        color: #FFFFFF;
        border-radius: 50%;
        font-size: 11px;
        font-weight: 700;
        margin-bottom: 10px;
    }

    .node.warning .node-num {
        background: #DD6B20;
    }

    .node.success .node-num {
        background: #2F855A;
    }

    .node-type {
        font-size: 9.5px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        font-weight: 700;
        color: #64748B;
        margin-bottom: 4px;
    }

    .node-title {
        font-size: 13px;
        font-weight: 700;
        color: #1E293B;
        line-height: 1.3;
        margin-bottom: 8px;
    }

    .node-desc {
        font-size: 11px;
        color: #475569;
        line-height: 1.4;
    }

    .node-tag {
        margin-top: auto;
        padding-top: 10px;
        font-size: 10px;
        color: #0369A1;
        font-weight: 600;
    }

    /* Decision and Alert layout */
    .flow-row-top {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 16px;
        margin-bottom: 24px;
    }

    .flow-row-bottom {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
    }

    .decision-container {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .decision-box {
        background: #FEF3C7;
        border: 2px dashed #D97706;
        border-radius: 12px;
        padding: 12px 14px;
        text-align: center;
    }
    .decision-box h4 {
        margin: 0;
        font-size: 12.5px;
        color: #92400E;
    }

    .branch-no {
        background: #FFF5F5;
        border: 1.5px solid #FEB2B2;
        border-radius: 10px;
        padding: 10px 12px;
    }
    .branch-no h5 {
        margin: 0 0 4px 0;
        color: #C53030;
        font-size: 11.5px;
    }
    .branch-no p {
        margin: 0;
        font-size: 10.5px;
        color: #742A2A;
    }

    .connector-text {
        text-align: center;
        font-size: 11px;
        font-weight: 700;
        color: #2B6CB0;
        margin: 6px 0;
    }

    .footer-bar {
        margin-top: 24px;
        padding-top: 14px;
        border-top: 1px solid #E2E8F0;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11px;
        color: #94A3B8;
    }
</style>
</head>
<body>

<div class="diagram-card">
    <div class="diagram-header">
        <div class="title-area">
            <h2>Pipeline Automático de Reproceso y Transmisión SFTP</h2>
            <p>Arquitectura Asíncrona de 5 Estados · Oracle NetSuite ↔ Servidor Flanigans</p>
        </div>
        <div>
            <span class="badge-tag">Protano's Bakery · Versión 1.0 Oficial</span>
        </div>
    </div>

    <!-- Top Flow: Steps 1, 2 and Decision -->
    <div class="flow-row-top">
        <!-- Step 1 -->
        <div class="node primary">
            <div class="node-num">1</div>
            <div class="node-type">Suitelet Script</div>
            <div class="node-title">Apertura y Selección</div>
            <div class="node-desc">El usuario abre el Suitelet, selecciona la fecha de facturación y presiona <b>Send Invoices via SFTP</b>.</div>
            <div class="node-tag">→ Validación inmediata en pantalla</div>
        </div>

        <!-- Step 2 -->
        <div class="node primary">
            <div class="node-num">2</div>
            <div class="node-type">Suitelet / Scheduled</div>
            <div class="node-title">Búsqueda de Facturas</div>
            <div class="node-desc">Consulta dinámica de clientes Flanigans (Custom Record) y búsqueda de facturas para la fecha indicada.</div>
            <div class="node-tag">→ 0 IDs fijos en código</div>
        </div>

        <!-- Decision Box & No Branch -->
        <div class="decision-container">
            <div class="decision-box">
                <h4>¿Existen facturas para la fecha?</h4>
            </div>
            <div class="branch-no">
                <h5>✖ NO → Aviso Preventivo en Pantalla</h5>
                <p>Muestra alerta: <i>"No se encontraron facturas"</i>. Detiene el proceso y evita enviar archivos vacíos al SFTP.</p>
            </div>
        </div>
    </div>

    <div class="connector-text">▼ SÍ (Facturas encontradas) → Encolamiento Asíncrono de Tarea en NetSuite</div>

    <!-- Bottom Flow: Steps 3, 4, 5 and 6 -->
    <div class="flow-row-bottom">
        <!-- Step 3 -->
        <div class="node primary">
            <div class="node-num">3</div>
            <div class="node-type">Scheduled Script</div>
            <div class="node-title">Generación Archivo Plano</div>
            <div class="node-desc">Construye el archivo <code>.txt</code> con formato exacto de cabeceras/líneas y lo guarda en File Cabinet (Carpeta <code>1440652</code>).</div>
            <div class="node-tag">→ Mismo estándar Flanigans</div>
        </div>

        <!-- Step 4 -->
        <div class="node primary">
            <div class="node-num">4</div>
            <div class="node-type">Scheduled Script (N/sftp)</div>
            <div class="node-title">Transmisión SFTP</div>
            <div class="node-desc">Conexión cifrada con Password GUID hacia el servidor de Flanigans y depósito seguro del archivo.</div>
            <div class="node-tag">→ Bitácora: SFTP Status = OK</div>
        </div>

        <!-- Step 5 -->
        <div class="node primary">
            <div class="node-num">5</div>
            <div class="node-type">Scheduled Script (N/email)</div>
            <div class="node-title">Notificación por Correo</div>
            <div class="node-desc">Despacha automáticamente el correo electrónico a operaciones con el archivo <code>.txt</code> adjunto y resumen.</div>
            <div class="node-tag">→ Respaldo operativo inmediato</div>
        </div>

        <!-- Step 6 -->
        <div class="node success">
            <div class="node-num">6</div>
            <div class="node-type">Map/Reduce Script</div>
            <div class="node-title">Marcado en Facturas</div>
            <div class="node-desc">Sella en paralelo las 3 casillas de cabecera en cada factura con 3 reintentos ante caídas cloud (<code>SSS_APP_SERVER_RESTART</code>).</div>
            <div class="node-tag">→ Bitácora: Invoices Status = OK</div>
        </div>
    </div>

    <div class="footer-bar">
        <span>Diseñado y Desarrollado por <b>Efficientix</b> para <b>Protano's Bakery</b></span>
        <span>Módulo: Reproceso Manual y Transmisión SFTP de Facturas</span>
    </div>
</div>

</body>
</html>`;

const diagramHtmlPath = path.join(docDir, 'diagram_render.html');
const diagramPngPath = path.join(imgDir, 'Pipeline_Reproceso_Protanos.png');
fs.writeFileSync(diagramHtmlPath, diagramHtml, 'utf8');

const edgeExe = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

try {
    execFileSync(edgeExe, [
        '--headless',
        '--disable-gpu',
        '--window-size=1250,680',
        `--screenshot=${diagramPngPath}`,
        diagramHtmlPath
    ]);
    console.log(`Diagrama generado exitosamente en: ${diagramPngPath}`);
} catch (e) {
    console.error('Error al generar screenshot del diagrama con Edge:', e);
}
