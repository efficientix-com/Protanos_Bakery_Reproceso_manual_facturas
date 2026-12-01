/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 * 
 * EFX_PB_GenerarPasswordGuid_SL.js
 * Suitelet de utilidad para generar y capturar el Password GUID (N/https createSecretKey / form.addCredentialField).
 */
define(['N/ui/serverWidget', 'N/log'], (serverWidget, log) => {

    const onRequest = (context) => {
        const { request, response } = context;

        if (request.method === 'GET') {
            const form = serverWidget.createForm({
                title: 'SFTP Password GUID Generator (Efficientix)'
            });

            form.addSubmitButton({
                label: 'Generate & Show Password GUID'
            });

            const credField = form.addCredentialField({
                id: 'custpage_sftp_password',
                label: 'SFTP Password (Secret)',
                restrictToDomains: [
                    'a1f51.us-west-1.sftpcloud.io',
                    'sftpcloud.io',
                    'sftp.net-chef.com',
                    '66.151.178.136'
                ],
                restrictToScriptIds: [
                    'customscript_erpg_sftp_connection',
                    'customscript_efx_pb_reproceso_sl',
                    'customscript_efx_pb_actualizar_mr'
                ],
                restrictToCurrentUser: false
            });
            credField.isMandatory = true;

            const helpField = form.addField({
                id: 'custpage_help_text',
                type: serverWidget.FieldType.INLINEHTML,
                label: 'Instructions'
            });
            helpField.defaultValue = `
                <div style="padding: 12px; background-color: #f0f4f8; border-left: 4px solid #1a73e8; margin-bottom: 15px; font-size: 13px;">
                    <p><b>Instrucciones:</b></p>
                    <ol>
                        <li>Ingresa la contraseña del servidor SFTP en el campo inferior.</li>
                        <li>Haz clic en <b>"Generate & Show Password GUID"</b>.</li>
                        <li>Este Suitelet generará el <b>Password GUID</b> con permisos habilitados para el Scheduled Script (<code>customscript_erpg_sftp_connection</code>).</li>
                        <li>Copia el GUID obtenido y pégalo en el Deployment del Scheduled Script.</li>
                    </ol>
                </div>
            `;

            response.writePage(form);

        } else {
            // POST Method
            const passwordGuid = request.parameters.custpage_sftp_password;
            log.audit('Password GUID Generado', `GUID: ${passwordGuid}`);

            const form = serverWidget.createForm({
                title: 'Password GUID Result'
            });

            const resultField = form.addField({
                id: 'custpage_result_html',
                type: serverWidget.FieldType.INLINEHTML,
                label: 'Result'
            });

            resultField.defaultValue = `
                <div style="padding: 20px; background-color: #e6f4ea; border: 1px solid #34a853; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #137333; margin-top: 0;">¡Password GUID Generado Exitosamente!</h3>
                    <p style="font-size: 14px;">Copia este valor y configúralo en el parámetro <b>Password</b> de los deployments del script:</p>
                    <div style="background: #ffffff; border: 2px dashed #34a853; padding: 12px; font-family: monospace; font-size: 16px; font-weight: bold; color: #202124; user-select: all;">
                        ${passwordGuid || 'No se recibió GUID'}
                    </div>
                    <p style="margin-top: 15px; font-size: 12px; color: #5f6368;">
                        * Este GUID está habilitado para ser desencriptado por <code>customscript_erpg_sftp_connection</code>.
                    </p>
                </div>
                <div style="margin-top: 15px;">
                    <a href="${request.url}" style="background-color: #1a73e8; color: white; padding: 8px 16px; text-decoration: none; border-radius: 4px; font-weight: 500;">Generar otro GUID</a>
                </div>
            `;

            response.writePage(form);
        }
    };

    return { onRequest };
});
