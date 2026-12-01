/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 *
 * [EFX] PB - Actualización Asíncrona de Facturas SFTP
 * Desarrollado por Efficientix (EFX)
 *
 * Procesa masiva y asíncronamente el marcado de facturas (3 campos)
 * tras el envío exitoso del archivo al SFTP de Flanigans.
 */
define([
    'N/record',
    'N/runtime',
    'N/format',
    '../Utils_SFTP/EFX_PB_Constantes_LIB'
], (record, runtime, format, constantes) => {

    /**
     * Obtiene la lista de facturas a marcar desde los parámetros del script
     */
    const getInputData = () => {
        const scriptObj = runtime.getCurrentScript();
        const logId = scriptObj.getParameter({ name: 'custscript_efx_pb_mr_log_id' });
        const invoiceIdsParam = scriptObj.getParameter({ name: 'custscript_efx_pb_mr_invoice_ids' }) || '';
        const fileId = scriptObj.getParameter({ name: 'custscript_efx_pb_mr_file_id' }) || null;

        log.audit('MR getInputData', `Iniciando actualización para Log #${logId} | File ID: ${fileId}`);

        // Actualizar bitácora a 'En proceso' en la columna de Facturas
        if (logId) {
            try {
                record.submitFields({
                    type: constantes.RECORDS.LOG.ID,
                    id: logId,
                    values: {
                        [constantes.RECORDS.LOG.FIELDS.ESTADO_FACTURAS]: constantes.LISTS.ESTADO_ENVIO.VALORES.EN_PROCESO
                    }
                });
            } catch (eLog) {
                log.error('Error actualizando log a En Proceso en MR', eLog.message);
            }
        }

        const idList = invoiceIdsParam.split(',').map(id => id.trim()).filter(Boolean);
        log.audit('Facturas a procesar en MR', `Total IDs: ${idList.length}`);

        return idList.map(invId => ({
            id: invId,
            fileId: fileId,
            logId: logId
        }));
    };

    /**
     * Procesa cada factura individualmente con tolerancia a reintentos
     */
    const map = (context) => {
        const item = JSON.parse(context.value);
        const invId = item.id;
        const fileId = item.fileId;
        const nowTimestamp = format.format({ value: new Date(), type: format.Type.DATETIME });

        const valuesToUpdate = {
            [constantes.TRANSACTION_FIELDS.ENVIADO_SFTP]: true,
            [constantes.TRANSACTION_FIELDS.FECHA_ENVIO_SFTP]: nowTimestamp
        };

        if (fileId) {
            valuesToUpdate[constantes.TRANSACTION_FIELDS.ARCHIVO_SFTP] = fileId;
        }

        let updated = false;
        let lastError = null;

        for (let attempt = 1; attempt <= 3 && !updated; attempt++) {
            try {
                record.submitFields({
                    type: record.Type.INVOICE,
                    id: invId,
                    values: valuesToUpdate,
                    options: {
                        enableSourcing: false,
                        ignoreMandatoryFields: true
                    }
                });
                updated = true;
            } catch (err) {
                lastError = err;
                log.warn(`Reintento #${attempt} para factura #${invId}`, err.message);
            }
        }

        if (updated) {
            log.debug('Factura marcada OK', `Invoice #${invId}`);
            context.write({
                key: 'summary',
                value: { success: true, id: invId }
            });
        } else {
            log.error('Error marcando factura en MR tras 3 intentos', `Invoice #${invId} - ${lastError?.message}`);
            context.write({
                key: 'summary',
                value: { success: false, id: invId, error: lastError?.message || 'Unknown error' }
            });
        }
    };

    /**
     * Consolida el resultado final y actualiza la bitácora
     */
    const summarize = (summaryContext) => {
        const scriptObj = runtime.getCurrentScript();
        const logId = scriptObj.getParameter({ name: 'custscript_efx_pb_mr_log_id' });

        let totalSuccess = 0;
        let totalFailed = 0;
        const errorList = [];

        // Contabilizar errores a nivel de map/input
        if (summaryContext.inputSummary.error) {
            log.error('Input Error en MR', summaryContext.inputSummary.error);
        }

        summaryContext.mapSummary.errors.iterator().each((key, error) => {
            log.error(`Map Error para key ${key}`, error);
            totalFailed++;
            errorList.push(`Key ${key}: ${error}`);
            return true;
        });

        summaryContext.output.iterator().each((key, valueStr) => {
            try {
                const res = JSON.parse(valueStr);
                if (res.success) {
                    totalSuccess++;
                } else {
                    totalFailed++;
                    if (res.error) errorList.push(`ID #${res.id}: ${res.error}`);
                }
            } catch (eParse) {
                log.error('Error parseando resultado en summarize', eParse.message);
            }
            return true;
        });

        log.audit('MR Summary Finalizado', `Exitosas: ${totalSuccess} | Fallidas: ${totalFailed}`);

        if (logId) {
            try {
                const finalStatus = (totalFailed === 0) 
                    ? constantes.LISTS.ESTADO_ENVIO.VALORES.OK 
                    : constantes.LISTS.ESTADO_ENVIO.VALORES.ERROR;

                const valuesToSubmit = {
                    [constantes.RECORDS.LOG.FIELDS.ESTADO_FACTURAS]: finalStatus,
                    [constantes.RECORDS.LOG.FIELDS.FIN]: new Date()
                };

                if (totalFailed > 0) {
                    const currentDetail = errorList.slice(0, 5).join(' | ');
                    valuesToSubmit[constantes.RECORDS.LOG.FIELDS.DETALLE_ERROR] = `MR Invoice Marking Errors: ${currentDetail}`.substring(0, 300);
                }

                const statusName = constantes.LISTS.ESTADO_ENVIO.NOMBRES[finalStatus] || 'OK';

                record.submitFields({
                    type: constantes.RECORDS.LOG.ID,
                    id: logId,
                    values: valuesToSubmit
                });

                log.audit('Bitácora Actualizada por MR', `Log #${logId} actualizado con estado de facturas: ${statusName}`);
            } catch (eUpdLog) {
                log.error('Error actualizando bitácora en summarize', eUpdLog.message);
            }
        }
    };

    return {
        getInputData,
        map,
        summarize
    };
});
