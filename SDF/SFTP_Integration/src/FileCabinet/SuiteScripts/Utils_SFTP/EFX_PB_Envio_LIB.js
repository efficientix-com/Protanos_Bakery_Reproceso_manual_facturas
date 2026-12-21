/**
 * @NApiVersion 2.1
 * @NModuleScope SameAccount
 *
 * Módulo de negocio para búsqueda de facturas, generación de TXT/TSV (H/D),
 * actualización de campos y envío de correos de resumen (Protano's Bakery)
 * Desarrollado por Efficientix (EFX)
 */
define([
    'N/search',
    'N/record',
    'N/file',
    'N/email',
    'N/runtime',
    'N/format',
    'N/log',
    './EFX_PB_Constantes_LIB'
], (
    search,
    record,
    file,
    email,
    runtime,
    format,
    log,
    constantes
) => {

    /**
     * Obtiene la lista de IDs internos de clientes/sucursales activos desde el Custom Record
     * Si el Custom Record está vacío o no tiene activos, retorna la lista por defecto.
     * @returns {Array<string>} Lista de IDs internos de clientes
     */
    const obtenerClientesSftpActivos = () => {
        const clientes = [];
        try {
            const clienteSearch = search.create({
                type: constantes.RECORDS.CLIENTES_SFTP.ID,
                filters: [
                    ['isinactive', 'is', 'F']
                ],
                columns: [
                    search.createColumn({ name: constantes.RECORDS.CLIENTES_SFTP.FIELDS.CLIENTE_REF })
                ]
            });

            clienteSearch.run().each((result) => {
                const clienteId = result.getValue({ name: constantes.RECORDS.CLIENTES_SFTP.FIELDS.CLIENTE_REF });
                if (clienteId && clientes.indexOf(clienteId.toString()) === -1) {
                    clientes.push(clienteId.toString());
                }
                return true;
            });
        } catch (e) {
            log.error('LibEnvio:obtenerClientesSftpActivos:Warn', `Error al consultar customrecord_efx_pb_sftp_clientes: ${e.message}`);
        }

        if (clientes.length === 0) {
            log.audit('LibEnvio:obtenerClientesSftpActivos', 'No hay clientes registrados en customrecord_efx_pb_sftp_clientes.');
        }
        return clientes;
    };

    /**
     * Obtiene el conteo de facturas para una fecha y cliente, separando enviadas y pendientes
     * @param {Object} options
     * @param {string} options.fecha Fecha en formato NetSuite
     * @param {string|number|Array<string>} [options.customerId] ID o lista de IDs de clientes
     * @returns {Object} { total, enviadas, pendientes, ids, idsEnviados, idsPendientes }
     */
    const obtenerResumenFacturasFecha = (options) => {
        const { fecha, customerId } = options;
        if (!fecha) return { total: 0, enviadas: 0, pendientes: 0, ids: [], idsEnviados: [], idsPendientes: [] };

        const filters = [
            ['type', 'anyof', 'CustInvc'],
            'AND',
            ['mainline', 'is', 'T'],
            'AND',
            ['trandate', 'on', fecha]
        ];

        if (customerId) {
            const customerFilter = Array.isArray(customerId) ? customerId : [customerId];
            filters.push('AND', ['entity', 'anyof', customerFilter]);
        }

        const columns = [
            search.createColumn({ name: 'internalid' }),
            search.createColumn({ name: 'tranid' }),
            search.createColumn({ name: constantes.TRANSACTION_FIELDS.ENVIADO_SFTP })
        ];

        const invSearch = search.create({
            type: search.Type.INVOICE,
            filters: filters,
            columns: columns
        });

        const ids = [];
        const tranids = [];
        const idsEnviados = [];
        const idsPendientes = [];

        invSearch.run().each((result) => {
            const id = result.getValue({ name: 'internalid' });
            const tranId = result.getValue({ name: 'tranid' }) || id;
            const enviado = result.getValue({ name: constantes.TRANSACTION_FIELDS.ENVIADO_SFTP });
            const isEnviado = enviado === true || enviado === 'T';

            ids.push(id);
            tranids.push(tranId);
            if (isEnviado) {
                idsEnviados.push(id);
            } else {
                idsPendientes.push(id);
            }
            return true;
        });

        return {
            total: ids.length,
            enviadas: idsEnviados.length,
            pendientes: idsPendientes.length,
            ids: ids,
            tranids: tranids,
            idsEnviados: idsEnviados,
            idsPendientes: idsPendientes
        };
    };

    /**
     * Construye la búsqueda de facturas con las columnas y fórmulas oficiales para Flanigans (H y D)
     * @param {Object} options
     * @param {string} [options.fecha]
     * @param {Array<string|number>} [options.ids]
     * @param {string|number|Array<string>} [options.customerId]
     * @returns {search.Search}
     */
    const crearBusquedaFacturasFlanigans = (options) => {
        const { fecha, ids, customerId } = options;

        const filters = [
            ['type', 'anyof', 'CustInvc']
        ];

        if (ids && ids.length > 0) {
            filters.push('AND', ['internalid', 'anyof', ids]);
        } else {
            if (fecha) {
                filters.push('AND', ['trandate', 'on', fecha]);
            } else {
                filters.push('AND', ['trandate', 'within', 'today']);
            }

            if (customerId) {
                const customerFilter = Array.isArray(customerId) ? customerId : [customerId];
                filters.push('AND', ['name', 'anyof', customerFilter]);
            } else {
                filters.push('AND', ['name', 'anyof', constantes.CONFIG_DEFAULT.CLIENTES_FLANIGANS]);
            }
        }

        const columns = [
            search.createColumn({ name: 'internalid' }),
            search.createColumn({ name: 'mainline' }),
            search.createColumn({
                name: 'formulatext_linetypeind',
                formula: "CASE WHEN {mainline} = '*' THEN 'H' ELSE 'D' END",
                label: 'Line Type Indicator'
            }),
            search.createColumn({
                name: 'formulatext_venprodno',
                formula: "CASE WHEN {mainline} = '*' THEN '010408' ELSE {item.custitem1} END",
                label: 'VendorCode/Vendor Product Number'
            }),
            search.createColumn({
                name: 'formulatext_blank',
                formula: "CASE WHEN {mainline} = '*' THEN SUBSTR({custbodypb_custbody_trans_unit_numbers}, 5) ELSE '' END",
                label: 'Location Code'
            }),
            search.createColumn({
                name: 'formulatext_ponoinvqty',
                formula: "CASE WHEN {mainline} = '*' THEN {otherrefnum} ELSE TO_CHAR({quantityuom}) END",
                label: 'Purchase Order Number / Invoice Qty'
            }),
            search.createColumn({
                name: 'formulatext_invprice',
                formula: "CASE WHEN {mainline} = '*' THEN '' ELSE TO_CHAR(ROUND({rate} * NVL(TO_NUMBER({custcol4}), 1) * NVL(TO_NUMBER({custcol3}), 1), 2)) END",
                label: 'Invoice Price'
            }),
            search.createColumn({
                name: 'formulatext_invnocostprice',
                formula: "CASE WHEN {mainline} = '*' THEN LPAD(LTRIM({number},'INV-'),8,'0') ELSE TO_CHAR(ROUND({amount},2)) END",
                label: 'INV# + Cost Price'
            }),
            search.createColumn({
                name: 'formulatext_invdate',
                formula: "CASE WHEN {mainline} = '*' THEN TO_CHAR({trandate},'MM/DD/YYYY') ELSE '' END",
                label: 'INV Date'
            }),
            search.createColumn({
                name: 'formulatext_invoice',
                formula: "CASE WHEN {mainline} = '*' THEN TO_CHAR(ROUND({amount},2)) ELSE '' END",
                label: 'Invoice Total'
            })
        ];

        return search.create({
            type: 'transaction',
            filters: filters,
            columns: columns
        });
    };

    /**
     * Extrae las facturas y genera el contenido TSV tabulado
     * @param {Object} options
     * @param {string} [options.fecha]
     * @param {Array<string|number>} [options.ids]
     * @param {string|number} [options.customerId]
     * @returns {Object} { tsvContent, processedIds, lineCount }
     */
    const extraerContenidoTsv = (options) => {
        const invSearch = crearBusquedaFacturasFlanigans(options);
        let tsvString = '';
        const idSet = new Set();
        let lineCount = 0;

        const pagedData = invSearch.runPaged({ pageSize: 1000 });
        pagedData.pageRanges.forEach((pageRange) => {
            const page = pagedData.fetch({ index: pageRange.index });
            page.data.forEach((result) => {
                const internalId = result.getValue({ name: 'internalid' });
                if (internalId) {
                    idSet.add(internalId);
                }

                const lineTypeIndicator = result.getValue({ name: 'formulatext_linetypeind' }) || '';
                const venProdNo = result.getValue({ name: 'formulatext_venprodno' }) || '';
                const blankColumn = result.getValue({ name: 'formulatext_blank' }) || '';
                const poNoInvQty = result.getValue({ name: 'formulatext_ponoinvqty' }) || '';
                const invPrice = result.getValue({ name: 'formulatext_invprice' }) || '';
                const invNoCostPrice = result.getValue({ name: 'formulatext_invnocostprice' }) || '';
                const invDate = result.getValue({ name: 'formulatext_invdate' }) || '';
                const invoiceTotal = result.getValue({ name: 'formulatext_invoice' }) || '';

                tsvString += `${lineTypeIndicator}\t${venProdNo}\t${blankColumn}\t${poNoInvQty}\t${invPrice}\t${invNoCostPrice}\t${invDate}\t${invoiceTotal}\n`;
                lineCount++;
            });
        });

        return {
            tsvContent: tsvString,
            processedIds: Array.from(idSet),
            lineCount: lineCount
        };
    };

    /**
     * Construye el nombre estándar del archivo TXT según la fecha (formato MMDDYYYY)
     * @param {Object} [options]
     * @param {string|Date} [options.fecha] Fecha de referencia
     * @param {string} [options.prefijo='009_Protanos_'] Prefijo oficial
     * @returns {string} Nombre del archivo TXT (ej: 009_Protanos_11302026.txt)
     */
    const construirNombreArchivo = (options = {}) => {
        const { fecha, prefijo = '009_Protanos_' } = options;
        let mm, dd, yyyy;

        if (fecha && typeof fecha === 'string') {
            // Intentar parsear formato D/M/YYYY o M/D/YYYY o YYYY-M-D
            const parts = fecha.split(/[\/\-]/);
            if (parts.length === 3) {
                if (parts[0].length === 4) {
                    // YYYY-MM-DD
                    yyyy = parts[0];
                    mm = String(parts[1]).padStart(2, '0');
                    dd = String(parts[2]).padStart(2, '0');
                } else {
                    // NetSuite Standard Date format
                    try {
                        const parsedDate = format.parse({ value: fecha, type: format.Type.DATE });
                        if (parsedDate instanceof Date && !isNaN(parsedDate.getTime())) {
                            dd = String(parsedDate.getDate()).padStart(2, '0');
                            mm = String(parsedDate.getMonth() + 1).padStart(2, '0');
                            yyyy = parsedDate.getFullYear();
                        }
                    } catch (e) {
                        // Fallback manual
                        mm = String(parts[0]).padStart(2, '0');
                        dd = String(parts[1]).padStart(2, '0');
                        yyyy = parts[2];
                    }
                }
            }
        }

        if (!mm || !dd || !yyyy) {
            const today = new Date();
            dd = String(today.getDate()).padStart(2, '0');
            mm = String(today.getMonth() + 1).padStart(2, '0');
            yyyy = today.getFullYear();
        }

        const dateStr = `${mm}${dd}${yyyy}`;
        return `${prefijo}${dateStr}.txt`;
    };

    /**
     * Genera el objeto File de NetSuite en formato PLAINTEXT (TSV)
     * @param {Object} options
     * @param {string} options.contenido Contenido del archivo TSV
     * @param {string} options.nombreArchivo Nombre del archivo TXT
     * @param {number|string} [options.folderId] ID de carpeta en File Cabinet
     * @returns {file.File} Objeto File de NetSuite
     */
    const generarArchivoTxt = (options) => {
        const { contenido, nombreArchivo, folderId } = options;
        log.audit('LibEnvio:generarArchivoTxt', `Creando archivo PLAINTEXT: ${nombreArchivo} (Folder: ${folderId || 'Default'})`);

        const fileOptions = {
            name: nombreArchivo,
            fileType: file.Type.PLAINTEXT,
            contents: contenido
        };

        if (folderId) {
            fileOptions.folder = parseInt(folderId, 10);
        }

        return file.create(fileOptions);
    };

    /**
     * Marca las facturas procesadas con los 3 Transaction Body Fields
     * @param {Object} options
     * @param {Array<string|number>} options.ids IDs de facturas a marcar
     * @param {number|string} [options.fileId] ID del archivo en File Cabinet
     * @returns {Object} { exitosas, fallidas }
     */
    const marcarFacturasEnviadas = (options) => {
        const { ids, fileId } = options;
        const exitosas = [];
        const fallidas = [];

        if (!ids || ids.length === 0) {
            return { exitosas, fallidas };
        }

        const now = new Date();
        const fechaHoraActual = format.format({
            value: now,
            type: format.Type.DATETIME
        });

        log.audit('LibEnvio:marcarFacturasEnviadas', `Iniciando marcado para ${ids.length} facturas con Timestamp: ${fechaHoraActual}`);

        ids.forEach((id) => {
            try {
                const valuesToSubmit = {
                    [constantes.TRANSACTION_FIELDS.ENVIADO_SFTP]: true,
                    [constantes.TRANSACTION_FIELDS.FECHA_ENVIO_SFTP]: fechaHoraActual
                };

                if (fileId) {
                    valuesToSubmit[constantes.TRANSACTION_FIELDS.ARCHIVO_SFTP] = fileId;
                }

                record.submitFields({
                    type: record.Type.INVOICE,
                    id: id,
                    values: valuesToSubmit,
                    options: {
                        enableSourcing: false,
                        ignoreMandatoryFields: true
                    }
                });

                exitosas.push(id);
            } catch (err) {
                log.error('LibEnvio:marcarFacturasEnviadas:Error', `Error marcando factura ${id}: ${err.message}`);
                fallidas.push({ id: id, error: err.message });
            }
        });

        log.audit('LibEnvio:marcarFacturasEnviadas', `Marcado completado. Exitosas: ${exitosas.length}, Fallidas: ${fallidas.length}`);
        return { exitosas, fallidas };
    };

    /**
     * Envía correo de resumen de envío SFTP
     * @param {Object} options
     * @param {Array<string>} options.destinatarios
     * @param {string} options.fecha
     * @param {number} options.numFacturas
     * @param {string} options.nombreArchivo
     * @param {file.File} [options.archivoAdjunto]
     * @param {string} options.estado 'OK' | 'ERROR'
     * @param {string} [options.detalleError]
     */
    const enviarCorreoResumen = (options) => {
        const {
            destinatarios,
            fecha,
            numFacturas,
            nombreArchivo,
            archivoAdjunto,
            estado,
            detalleError
        } = options;

        if (!destinatarios || destinatarios.length === 0) {
            log.audit('LibEnvio:enviarCorreoResumen', 'No se definieron destinatarios para el correo de resumen.');
            return;
        }

        const currentUser = runtime.getCurrentUser();
        const authorId = currentUser ? currentUser.id : -5;

        const isOk = estado === 'OK';
        const subject = `[SFTP Protano's] ${isOk ? '✓ Éxito' : '✗ Error'} - Envío de Facturas Flanigans (${fecha || 'Hoy'})`;

        const body = `
            <h2>Resumen de Procesamiento SFTP - Protano's Bakery</h2>
            <p>Se ha ejecutado el proceso de transmisión de facturas hacia Flanigans.</p>
            <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse; font-family:Arial, sans-serif; font-size:13px;">
                <tr style="background:#f2f2f2;"><th>Parámetro</th><th>Valor</th></tr>
                <tr><td><b>Estado:</b></td><td>${isOk ? '<span style="color:green; font-weight:bold;">EXITOSO</span>' : '<span style="color:red; font-weight:bold;">ERROR</span>'}</td></tr>
                <tr><td><b>Fecha Transacciones:</b></td><td>${fecha || 'N/A'}</td></tr>
                <tr><td><b>Total Facturas Procesadas:</b></td><td>${numFacturas}</td></tr>
                <tr><td><b>Archivo Generado:</b></td><td>${nombreArchivo || 'N/A'}</td></tr>
                ${detalleError ? `<tr><td><b>Detalle Error:</b></td><td style="color:red;">${detalleError}</td></tr>` : ''}
            </table>
            <br>
            <p style="font-size:11px; color:#666;">Este es un mensaje generado automáticamente por el sistema NetSuite de Protano's Bakery.</p>
        `;

        try {
            const emailOptions = {
                author: authorId > 0 ? authorId : -5,
                recipients: destinatarios,
                subject: subject,
                body: body
            };

            if (archivoAdjunto) {
                emailOptions.attachments = [archivoAdjunto];
            }

            email.send(emailOptions);
            log.audit('LibEnvio:enviarCorreoResumen', `Correo enviado exitosamente a: ${destinatarios.join(', ')}`);
        } catch (err) {
            log.error('LibEnvio:enviarCorreoResumen:Error', `No se pudo enviar el correo de resumen: ${err.message}`);
        }
    };

    return {
        obtenerClientesSftpActivos,
        obtenerResumenFacturasFecha,
        crearBusquedaFacturasFlanigans,
        extraerContenidoTsv,
        construirNombreArchivo,
        generarArchivoTxt,
        marcarFacturasEnviadas,
        enviarCorreoResumen
    };
});
