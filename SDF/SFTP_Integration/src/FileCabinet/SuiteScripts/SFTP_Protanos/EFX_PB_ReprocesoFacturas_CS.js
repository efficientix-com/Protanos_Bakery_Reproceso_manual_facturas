/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 *
 * Client Script para la interfaz del Suitelet de Reproceso SFTP (Protano's Bakery)
 * Desarrollado por Efficientix (EFX)
 */
define(['N/ui/dialog', 'N/currentRecord'], 
(dialog, currentRecord) => {

    /**
     * Función llamada al cargar la página
     * @param {Object} scriptContext
     */
    const pageInit = (scriptContext) => {
        // Inicialización
    };

    /**
     * Valida campos obligatorios y previene doble clic
     * @param {Object} scriptContext
     * @returns {boolean}
     */
    const saveRecord = (scriptContext) => {
        const rec = scriptContext.currentRecord;
        const fecha = rec.getValue({ fieldId: 'custpage_fecha' });

        if (!fecha) {
            dialog.alert({
                title: 'Required Field',
                message: 'Please select a valid date to resend invoices.'
            });
            return false;
        }

        const btnSubmit = document.getElementById('submitter');
        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.value = 'Queueing transmission...';
        }

        return true;
    };

    /**
     * Recarga el Suitelet para refrescar la bitácora
     */
    const recargarPantalla = () => {
        const urlSinParametros = window.location.href.split('?')[0];
        const scriptDeployMatch = window.location.href.match(/script=[^&]+&deploy=[^&]+/);
        if (scriptDeployMatch) {
            window.location.href = `${urlSinParametros}?${scriptDeployMatch[0]}`;
        } else {
            window.location.reload();
        }
    };

    /**
     * Abre la lista / gestión del Custom Record de Clientes SFTP
     */
    const administrarClientes = () => {
        window.open('/app/common/custom/custrecordentrylist.nl?rectype=customrecord_efx_pb_sftp_clientes', '_blank');
    };

    /**
     * Abre la carpeta de archivos SFTP en el File Cabinet de NetSuite
     */
    const abrirFileCabinet = () => {
        window.open('/app/common/media/mediaitemfolders.nl?folder=1440652', '_blank');
    };

    return {
        pageInit: pageInit,
        saveRecord: saveRecord,
        recargarPantalla: recargarPantalla,
        administrarClientes: administrarClientes,
        abrirFileCabinet: abrirFileCabinet
    };
});
