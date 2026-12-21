/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 *
 * Generates a NetSuite Password GUID for the SFTP integration.
 */
define([
    'N/ui/serverWidget',
    'N/ui/message',
    'N/sftp'
], (
    serverWidget,
    message,
    sftp
) => {
    const SCRIPT_ID = 'customscript_efx_pb_gen_pwd_guid';
    const SCHEDULED_SCRIPT_ID = 'customscript_erpg_sftp_connection';
    const SFTP_DOMAIN = 'us-east-1.sftpcloud.io';
    const SFTP_PORT = 22;
    const SFTP_USERNAME = 'e9b3e3fa3a1649cc85853bb5e65c2b82';
    const SFTP_DIRECTORY = '/';
    const HOST_KEY_TYPE = 'ecdsa';
    const HOST_KEY_BASE64 = 'AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAAIbmlzdHAyNTYAAABBBELYopkHc6vi++AqprGSo00zclDui4Ywj08QrnZgkLOF9v8PX8nlNErFMpnq9XyDGhYTKcWK/NtmeHYJIeQ89XM=';
    const HOST_KEY_LINE = `${SFTP_DOMAIN} ecdsa-sha2-nistp256 ${HOST_KEY_BASE64}`;

    const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);

    const onRequest = (context) => {
        const { request, response } = context;
        const form = serverWidget.createForm({
            title: 'Generar y probar Password GUID SFTP'
        });

        if (request.method === 'POST') {
            const passwordGuid = request.parameters.custpage_sftp_password;
            if (passwordGuid) {
                let connectionResult;
                let connectionError = '';

                try {
                    sftp.createConnection({
                        url: SFTP_DOMAIN,
                        port: SFTP_PORT,
                        username: SFTP_USERNAME,
                        passwordGuid: passwordGuid,
                        hostKey: HOST_KEY_BASE64,
                        hostKeyType: HOST_KEY_TYPE,
                        directory: SFTP_DIRECTORY,
                        timeout: 20
                    });
                    connectionResult = 'Conexión SFTP exitosa';
                } catch (error) {
                    connectionResult = 'No se pudo conectar al SFTP';
                    connectionError = `<br><b>Detalle:</b> ${escapeHtml(error.message || error)}`;
                }

                form.addPageInitMessage({
                    type: connectionError ? message.Type.ERROR : message.Type.CONFIRMATION,
                    title: connectionResult,
                    message: `<b>Servidor:</b> ${SFTP_DOMAIN}:${SFTP_PORT}<br><b>Usuario:</b> ${SFTP_USERNAME}<br><b>Directorio:</b> ${SFTP_DIRECTORY}<br><b>Host Key Type:</b> ${HOST_KEY_TYPE}<br><b>Host Key (Base64 para N/sftp):</b><br><code>${HOST_KEY_BASE64}</code><br><b>Host Key completa:</b><br><code>${HOST_KEY_LINE}</code>${connectionError}<br><br><b>Password GUID generado:</b><br><code>${escapeHtml(passwordGuid)}</code><br><br>Copia el GUID al parámetro <b>custscript_erpg_sftp_password</b> del despliegue Scheduled Script.${connectionError ? '<br>Revisa que la contraseña sea correcta y que el host, directorio y Host Key correspondan al servidor.' : ''}`
                });
            } else {
                form.addPageInitMessage({
                    type: message.Type.ERROR,
                    title: 'No se recibió la contraseña',
                    message: 'Ingresa la contraseña SFTP normal en el campo seguro y vuelve a enviar el formulario. No ingreses un Password GUID.'
                });
            }
        } else {
            form.addPageInitMessage({
                type: message.Type.INFORMATION,
                title: 'Instrucciones',
                message: `Ingresa la contraseña SFTP normal en el campo seguro. Al enviar el formulario se generará el Password GUID y se probará la conexión con:<br><b>Servidor:</b> ${SFTP_DOMAIN}:${SFTP_PORT}<br><b>Usuario:</b> ${SFTP_USERNAME}<br><b>Directorio:</b> ${SFTP_DIRECTORY}<br><b>Host Key Type:</b> ${HOST_KEY_TYPE}<br><b>Host Key (Base64):</b><br><code>${HOST_KEY_BASE64}</code><br><b>Host Key completa:</b><br><code>${HOST_KEY_LINE}</code>`
            });
        }

        const passwordField = form.addCredentialField({
            id: 'custpage_sftp_password',
            label: 'Contraseña SFTP (no un GUID)',
            restrictToScriptIds: [SCRIPT_ID, SCHEDULED_SCRIPT_ID],
            restrictToDomains: [SFTP_DOMAIN]
        });
        passwordField.maxLength = 64;

        form.addSubmitButton({
            label: 'Generar Password GUID'
        });

        response.writePage(form);
    };

    return {
        onRequest: onRequest
    };
});
