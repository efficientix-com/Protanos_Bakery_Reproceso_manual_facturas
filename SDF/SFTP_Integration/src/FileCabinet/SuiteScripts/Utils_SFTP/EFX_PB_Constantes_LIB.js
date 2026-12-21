/**
 * @NApiVersion 2.1
 * @NModuleScope SameAccount
 *
 * Constantes generales para el proyecto de Reproceso SFTP - Protano's Bakery
 * Desarrollado por Efficientix (EFX)
 */
define([], () => {
    return {
        CONFIG_DEFAULT: {
            CLIENTE_DEFAULT: '3375',
            // Destinatario fijo de las notificaciones (éxito / error) del Scheduled Script.
            // En ejecuciones desde el formulario se agrega además el usuario registrado en la bitácora.
            EMAIL_NOTIFICACION: 'audit@protanosbakery.com'
        },
        RECORDS: {
            CLIENTES_SFTP: {
                ID: 'customrecord_efx_pb_sftp_clientes',
                FIELDS: {
                    CLIENTE_REF: 'custrecord_efx_pb_cliente_ref'
                }
            },
            LOG: {
                ID: 'customrecord_efx_pb_sftp_log',
                FIELDS: {
                    FECHA_SOLICITADA: 'custrecord_efx_pb_log_fecha_solicitada',
                    CLIENTE: 'custrecord_efx_pb_log_cliente',
                    USUARIO: 'custrecord_efx_pb_log_usuario',
                    INICIO: 'custrecord_efx_pb_log_inicio',
                    FIN: 'custrecord_efx_pb_log_fin',
                    TASK_ID: 'custrecord_efx_pb_log_task_id',
                    ESTADO: 'custrecord_efx_pb_log_estado',
                    NUM_FACTURAS: 'custrecord_efx_pb_log_num_facturas',
                    IDS_PROCESADOS: 'custrecord_efx_pb_log_ids_procesados',
                    NOMBRE_ARCHIVO: 'custrecord_efx_pb_log_nombre_archivo',
                    ARCHIVO: 'custrecord_efx_pb_log_archivo',
                    MODO: 'custrecord_efx_pb_log_modo',
                    DETALLE_ERROR: 'custrecord_efx_pb_log_detalle_error',
                    ESTADO_FACTURAS: 'custrecord_efx_pb_log_estado_facturas',
                    MR_TASK_ID: 'custrecord_efx_pb_log_mr_task_id'
                }
            }
        },
        TRANSACTION_FIELDS: {
            ENVIADO_SFTP: 'custbody_efx_pb_enviado_sftp',
            FECHA_ENVIO_SFTP: 'custbody_efx_pb_fecha_envio_sftp',
            ARCHIVO_SFTP: 'custbody_efx_pb_archivo_sftp'
        },
        LISTS: {
            ESTADO_ENVIO: {
                ID: 'customlist_efx_pb_estado_envio',
                VALORES: {
                    PENDIENTE: '1',
                    EN_PROCESO: '2',
                    OK: '3',
                    SIN_FACTURAS: '4',
                    ERROR: '5'
                },
                NOMBRES: {
                    '1': 'Pendiente',
                    '2': 'En proceso',
                    '3': 'OK',
                    '4': 'Sin facturas',
                    '5': 'Error'
                }
            }
        },
        SCRIPTS: {
            SUITELET: {
                SCRIPT_ID: 'customscript_efx_pb_reproceso_sl',
                DEPLOY_ID: 'customdeploy_efx_pb_reproceso_sl'
            },
            CLIENT_SCRIPT: {
                SCRIPT_ID: 'customscript_efx_pb_reproceso_cs'
            },
            SCHEDULED: {
                SCRIPT_ID: 'customscript_erpg_sftp_connection',
                DEPLOY_ID: 'customdeploy_erpg_sftp_connection_manual',
                PARAMS: {
                    RESEND_IDS: 'custscript_erpg_resend_internal_ids'
                }
            },
            MAP_REDUCE: {
                SCRIPT_ID: 'customscript_efx_pb_actualizar_mr',
                DEPLOY_ID: 'customdeploy_efx_pb_actualizar_mr',
                PARAMS: {
                    LOG_ID: 'custscript_efx_pb_mr_log_id',
                    INVOICE_IDS: 'custscript_efx_pb_mr_invoice_ids',
                    FILE_ID: 'custscript_efx_pb_mr_file_id'
                }
            }
        }
    };
});
