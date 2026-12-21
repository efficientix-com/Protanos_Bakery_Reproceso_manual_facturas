/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 *
 * [ERPG] SFTP Connection - Adaptado por Efficientix (EFX)
 * Integra marcación de facturas (3 campos) y notificación por correo.
 */
define([
	'N/search',
	'N/file',
	'N/sftp',
	'N/runtime',
	'N/record',
	'N/format',
	'N/email',
	'N/task',
	'./Utils_SFTP/EFX_PB_Constantes_LIB',
	'./Utils_SFTP/EFX_PB_Envio_LIB'
], function (search, file, sftp, runtime, record, format, email, task, constantes, libEnvio) {

	function execute(context) {
		const startTime = Date.now();
		var scriptObj = runtime.getCurrentScript();
		var bitacoraId = null;

		// Localizar registro de bitácora pendiente si existe
		try {
			var logSearch = search.create({
				type: 'customrecord_efx_pb_sftp_log',
				filters: [
					['custrecord_efx_pb_log_estado', 'anyof', ['1', '2']] // Pendiente o En Proceso
				],
				columns: [
					search.createColumn({ name: 'internalid', sort: search.Sort.DESC })
				]
			});
			var logRes = logSearch.run().getRange({ start: 0, end: 1 });
			if (logRes && logRes.length > 0) {
				bitacoraId = logRes[0].getValue({ name: 'internalid' });
				log.audit('Bitácora Detectada', `Iniciando procesamiento para Bitácora #${bitacoraId}`);
				try {
					record.submitFields({
						type: 'customrecord_efx_pb_sftp_log',
						id: bitacoraId,
						values: {
							'custrecord_efx_pb_log_estado': '2' // En proceso
						}
					});
				} catch (eUpdProc) {
					log.error('Error Actualizando Bitácora En Proceso', eUpdProc.message);
				}
			} else {
				log.audit('Bitácora Info', 'No se encontró registro de bitácora en estado Pendiente o En Proceso.');
			}
		} catch (eBitInit) {
			log.error('Error Buscando Bitácora Inicial', eBitInit.message);
		}

		try {
			var clientesActivos = libEnvio.obtenerClientesSftpActivos();
			log.audit('Clientes SFTP Configurados', `Total clientes activos para búsqueda programada: ${clientesActivos.length}`);

			var tsvString = ''; // Initialize the TSV string
			var invoiceSearchObj = search.create({
				type: "transaction",
				filters:
				[
					["type", "anyof", "CustInvc"], 
					"AND", 
					["name", "anyof", clientesActivos], //Add in customer internal id as needed
					// Lista original fija en Producción (antes de usar customrecord_efx_pb_sftp_clientes):
					// ["name","anyof","3809","3815","3827","3833","6148","3794","6125","3858","3864","3870","3789","3876","3888","3898","3908","6028","3926","3801","3846","3852","3882","3821","3839","3914","3920"],
					"AND",
					["trandate", "within", "today"]
				],
				columns:
				[
					search.createColumn({
						name: "internalid",
						label: "Internal ID"
					}),
					search.createColumn({
						name: "formulatext_linetypeind",
						formula: "CASE WHEN {mainline} = '*' THEN 'H' ELSE 'D' END",
						label: "Line Type Indicator"
					}),
					search.createColumn({
						name: "formulatext_venprodno",
						formula: "CASE WHEN {mainline} = '*' THEN '010408' ELSE {item.custitem1} END",
						label: "VendorCode/Vendor Product Number"
					}),
					search.createColumn({
						name: "formulatext_blank",
						formula: "CASE WHEN {mainline} = '*' THEN SUBSTR({custbodypb_custbody_trans_unit_numbers}, 5) ELSE '' END",
						label: "Location Code"
					}),
					search.createColumn({
						name: "formulatext_ponoinvqty",
						formula: "CASE WHEN {mainline} = '*' THEN {otherrefnum} ELSE TO_CHAR({quantityuom}) END",
						label: "Purchase Order Number / Invoice Qty"
					}),
					search.createColumn({
						name: "formulatext_invprice",
						formula: "CASE WHEN {mainline} = '*' THEN '' ELSE TO_CHAR(ROUND({rate} * NVL(TO_NUMBER({custcol4}), 1) * NVL(TO_NUMBER({custcol3}), 1), 2)) END",
						label: "Invoice Price"
					}),
					search.createColumn({
						name: "formulatext_invnocostprice",
						formula: "CASE WHEN {mainline} = '*' THEN LPAD(LTRIM({number},'INV-'),8,'0') ELSE TO_CHAR(ROUND({amount},2)) END",
						label: "INV# + Cost Price"
					}),
					search.createColumn({
						name: "formulatext_invdate",
						formula: "CASE WHEN {mainline} = '*' THEN TO_CHAR({trandate},'MM/DD/YYYY') ELSE '' END",
						label: "INV Date"
					}),
					search.createColumn({
						name: "formulatext_invoice",
						formula: "CASE WHEN {mainline} = '*' THEN TO_CHAR(ROUND({amount},2)) ELSE '' END",
						label: "Invoice Total"
					})
				]
			});
        
			// overwrite filters to add in manual processing
			var csv = scriptObj.getParameter({ name: 'custscript_erpg_resend_internal_ids' });

			if (csv && typeof csv === "string" && csv.trim() !== "") {
				let csvarray = csv.split(",").map(item => item.trim()).filter(Boolean);

				if (csvarray.length > 0) {
					invoiceSearchObj.filters = [
						search.createFilter({
							name: "internalid",
							operator: search.Operator.ANYOF,
							values: csvarray
						})
					];
				}
			}

			var processedInvoiceIds = new Set();
			var processedDateStr = null;

			// Si hay bitácora, intentar obtener la fecha solicitada de reproceso
			if (bitacoraId) {
				try {
					var logData = search.lookupFields({
						type: 'customrecord_efx_pb_sftp_log',
						id: bitacoraId,
						columns: ['custrecord_efx_pb_log_fecha_solicitada']
					});
					if (logData && logData.custrecord_efx_pb_log_fecha_solicitada) {
						processedDateStr = logData.custrecord_efx_pb_log_fecha_solicitada;
						log.debug('Fecha obtenida de Bitácora', processedDateStr);
					}
				} catch (eLogDate) {
					log.debug('Error obteniendo fecha de bitácora', eLogDate.message);
				}
			}

			var searchResultCount = invoiceSearchObj.runPaged().count;
			log.debug("invoiceSearchObj result count", searchResultCount);

			invoiceSearchObj.run().each(function (result) {
				var internalId = result.getValue({ name: 'internalid' });
				if (internalId) {
					processedInvoiceIds.add(internalId);
				}

				var lineTypeIndicator = result.getValue({ name: 'formulatext_linetypeind' });
				var venProdNo = result.getValue({ name: 'formulatext_venprodno' });
				var blankColumn = result.getValue({ name: 'formulatext_blank' });
				var poNoInvQty = result.getValue({ name: 'formulatext_ponoinvqty' });
				var invPrice = result.getValue({ name: 'formulatext_invprice' });
				var invNoCostPrice = result.getValue({ name: 'formulatext_invnocostprice' });
				var invDate = result.getValue({ name: 'formulatext_invdate' });
				var invoiceTotal = result.getValue({ name: 'formulatext_invoice' });

				// Capturar la fecha de las facturas procesadas si no se obtuvo de la bitácora
				if (!processedDateStr && invDate && invDate.trim() !== '') {
					processedDateStr = invDate.trim();
				}

				// Concatenate the row values, separated by tabs, and add a newline character at the end
				tsvString += lineTypeIndicator + '\t' + venProdNo + '\t' + blankColumn + '\t' + poNoInvQty + '\t' + invPrice + '\t' + invNoCostPrice + '\t' + invDate + '\t' + invoiceTotal + '\n';
				return true;
			});

			// Determinar la fecha para el nombre del archivo (formato MMDDYYYY)
			var formattedDate = '';
			if (processedDateStr) {
				var parts = processedDateStr.split('/');
				if (parts.length === 3) {
					var mm = parts[0].padStart(2, '0');
					var dd = parts[1].padStart(2, '0');
					var yyyy = parts[2];
					formattedDate = mm + '' + dd + '' + yyyy;
				}
			}

			// Fallback a hoy si no se pudo determinar
			if (!formattedDate) {
				var today = new Date();
				var dd = String(today.getDate()).padStart(2, '0');
				var mm = String(today.getMonth() + 1).padStart(2, '0');
				var yyyy = today.getFullYear();
				formattedDate = mm + '' + dd + '' + yyyy;
			}

			var fileName = '009_Protanos_' + formattedDate + '.txt';

			// Create a CSV file in the file cabinet
			var tsvFile = file.create({
				name: fileName,
				fileType: file.Type.PLAINTEXT,
				contents: tsvString,
				folder: 1440652
			});

			var fileId = tsvFile.save();
			log.audit('File Created', `Archivo guardado con ID: ${fileId} (${fileName})`);

			// Get SFTP credentials from script parameters
			var hostname = scriptObj.getParameter({ name: 'custscript_erpg_sftp_hostname' });
			var username = scriptObj.getParameter({ name: 'custscript_erpg_sftp_username' });
			var password = scriptObj.getParameter({ name: 'custscript_erpg_sftp_password' });
			var port = scriptObj.getParameter({ name: 'custscript_erpg_sftp_port' });

			//var hostKeyVar = "66.151.178.136 ecdsa-sha2-nistp384 AAAAE2VjZHNhLXNoYTItbmlzdHAzODQAAAAIbmlzdHAzODQAAABhBO0GzhXKX2LNTj3wrzwaMuXEW+Hca581i84wTaNG74Az8qBR/rWXPIXMBAFSA2Tvf8/e4fhL3urYaMvJe6soRdqGxa80/8Wl9evvN8oFrte2WFF+7Jk7NOap/Las1ZgsBw==";
			var hostKeyVar = "sftp.net-chef.com ecdsa-sha2-nistp384 AAAAE2VjZHNhLXNoYTItbmlzdHAzODQAAAAIbmlzdHAzODQAAABhBP06Ry+BsCkmmX1fwJmBOAjzsvfpQqnBUKeo07QhmsVqsUAczvVd+NfZq7VxzcllI4UZcxEYjnXttqzeqYuwjoNmNYE3aBFJfrFdTl0lwt6YRTsbCyWPc5WdyH1faF2WtQ==";
			var hostKeyTypeVar = "ecdsa";
			var sftpDirectory = "/inbound";

			var portNum = port ? parseInt(port, 10) : 22;

			// Set up SFTP connection
			log.audit('Creando Conexion SFTP', `Iniciando conexion a ${hostname}:${portNum} en directorio: ${sftpDirectory} con usuario: ${username}`);
			var connection = sftp.createConnection({
				username: username,
				passwordGuid: password,
				hostKey: hostKeyVar,
				hostKeyType: hostKeyTypeVar,
				url: hostname,
				port: portNum,
				directory: sftpDirectory
			});
			log.audit('Conexion SFTP Exitosa', `Conectado exitosamente a ${hostname}:${portNum}${sftpDirectory}`);

			// Upload the file
			log.audit('Subiendo Archivo', `Subiendo ${fileName} (replaceExisting: true) a ${sftpDirectory}...`);
			connection.upload({
				file: tsvFile,
				replaceExisting: true
			});
			log.audit('File Uploaded', `Archivo ${fileName} subido exitosamente a ${sftpDirectory}`);

			// ==========================================================
			// EFFICIENTIX: DESACOPLAMIENTO ASÍNCRONO VIA MAP/REDUCE
			// ==========================================================
			var invoiceIdsList = Array.from(processedInvoiceIds);
			var mrTaskId = null;

			if (bitacoraId) {
				try {
					record.submitFields({
						type: constantes.RECORDS.LOG.ID,
						id: bitacoraId,
						values: {
							[constantes.RECORDS.LOG.FIELDS.ESTADO]: constantes.LISTS.ESTADO_ENVIO.VALORES.OK, // SFTP Status = OK
							[constantes.RECORDS.LOG.FIELDS.ESTADO_FACTURAS]: constantes.LISTS.ESTADO_ENVIO.VALORES.EN_PROCESO, // Facturas Status = En Proceso
							[constantes.RECORDS.LOG.FIELDS.NOMBRE_ARCHIVO]: fileName,
							[constantes.RECORDS.LOG.FIELDS.ARCHIVO]: fileId,
							[constantes.RECORDS.LOG.FIELDS.NUM_FACTURAS]: invoiceIdsList.length,
							[constantes.RECORDS.LOG.FIELDS.DETALLE_ERROR]: `File ${fileName} successfully sent to SFTP. Invoices update triggered via Map/Reduce.`
						}
					});
					log.audit('Bitácora Actualizada SFTP OK', `Registro de bitácora #${bitacoraId} actualizado a SFTP OK | Facturas En Proceso`);
				} catch (eBitUpd) {
					log.error('Error Actualizando Bitácora SFTP OK', eBitUpd.message);
				}
			}

			// Disparar Map/Reduce para marcado de facturas de forma asíncrona
			if (invoiceIdsList.length > 0) {
				try {
					var mrTask = task.create({
						taskType: task.TaskType.MAP_REDUCE,
						scriptId: constantes.SCRIPTS.MAP_REDUCE.SCRIPT_ID,
						deploymentId: constantes.SCRIPTS.MAP_REDUCE.DEPLOY_ID,
						params: {
							[constantes.SCRIPTS.MAP_REDUCE.PARAMS.LOG_ID]: bitacoraId || '',
							[constantes.SCRIPTS.MAP_REDUCE.PARAMS.INVOICE_IDS]: invoiceIdsList.join(','),
							[constantes.SCRIPTS.MAP_REDUCE.PARAMS.FILE_ID]: fileId || ''
						}
					});
					mrTaskId = mrTask.submit();
					log.audit('Map/Reduce Triggered', `Tarea MR de actualización de facturas iniciada con Task ID: ${mrTaskId}`);

					if (bitacoraId && mrTaskId) {
						try {
							record.submitFields({
								type: constantes.RECORDS.LOG.ID,
								id: bitacoraId,
								values: {
									[constantes.RECORDS.LOG.FIELDS.MR_TASK_ID]: mrTaskId
								}
							});
						} catch (eTaskId) {
							log.error('Error Guardando MR Task ID en Bitácora', eTaskId.message);
						}
					}
				} catch (eMr) {
					log.error('Error Disparando Map/Reduce', eMr.message);
				}
			}

			// Enviar correo de éxito de transmisión SFTP
			try {
				var currentUser = runtime.getCurrentUser();
				var authorId = (currentUser && currentUser.id > 0) ? currentUser.id : -5;
				var recipients = obtenerDestinatarios(bitacoraId);

				var emailBodySuccess = `
					<div style="font-family: Arial, sans-serif; color: #333; max-width: 650px; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
						<div style="background-color: #2e7d32; color: #ffffff; padding: 18px 24px;">
							<h2 style="margin: 0; font-size: 20px;">Protano's Bakery - SFTP Invoice Transmission</h2>
							<p style="margin: 5px 0 0 0; font-size: 13px; opacity: 0.9;">Process Execution Summary</p>
						</div>
						<div style="padding: 24px;">
							<p style="font-size: 14px; line-height: 1.5; margin-top: 0;">The daily invoice transmission to Flanigans has completed successfully.</p>
							<table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 20px 0;">
								<tr style="background-color: #f8f9fa; border-bottom: 2px solid #dee2e6;">
									<th style="padding: 10px 12px; text-align: left; color: #495057;">Parameter</th>
									<th style="padding: 10px 12px; text-align: left; color: #495057;">Details</th>
								</tr>
								<tr style="border-bottom: 1px solid #dee2e6;">
									<td style="padding: 10px 12px; font-weight: bold;">Status:</td>
									<td style="padding: 10px 12px;"><span style="background-color: #e8f5e9; color: #2e7d32; font-weight: bold; padding: 4px 10px; border-radius: 4px; display: inline-block;">✓ SUCCESSFUL</span></td>
								</tr>
								<tr style="border-bottom: 1px solid #dee2e6;">
									<td style="padding: 10px 12px; font-weight: bold;">Generated File:</td>
									<td style="padding: 10px 12px;">${fileName} <span style="color: #6c757d;">(ID: ${fileId})</span></td>
								</tr>
								<tr style="border-bottom: 1px solid #dee2e6;">
									<td style="padding: 10px 12px; font-weight: bold;">Total Invoices Included:</td>
									<td style="padding: 10px 12px;">${invoiceIdsList.length}</td>
								</tr>
								<tr>
									<td style="padding: 10px 12px; font-weight: bold;">Invoices Update Process:</td>
									<td style="padding: 10px 12px; color: #0277bd; font-weight: bold;">In Progress (Asynchronous Map/Reduce)</td>
								</tr>
							</table>
							<p style="font-size: 11px; color: #888; margin-bottom: 0;">This is an automated notification generated by NetSuite. Please do not reply directly to this email.</p>
						</div>
					</div>
				`;

				if (recipients.length > 0) {
					email.send({
						author: authorId,
						recipients: recipients,
						subject: `[Protano's SFTP] ✓ Success - Flanigans Invoice Transmission (${formattedDate})`,
						body: emailBodySuccess,
						attachments: [tsvFile]
					});
					log.audit('Email Sent', `Success notification sent to: ${recipients.join(', ')}`);
				}
			} catch (eMailSucc) {
				log.error('Error Sending Success Email', eMailSucc.message);
			}

		} catch (err) {
			log.error('Error General en SFTP Connection', `${err.name || 'Error'}: ${err.message || err.toString()} | Stack: ${err.stack}`);
			if (bitacoraId) {
				try {
					record.submitFields({
						type: 'customrecord_efx_pb_sftp_log',
						id: bitacoraId,
						values: {
							'custrecord_efx_pb_log_estado': '5', // Error
							'custrecord_efx_pb_log_detalle_error': (err.message || err.toString()).substring(0, 300),
							'custrecord_efx_pb_log_fin': new Date()
						}
					});
					log.audit('Bitácora Marcada como ERROR', `Registro #${bitacoraId} actualizado a Error debido a: ${err.message}`);
				} catch (eBitErr) {
					log.error('Error Marcando Bitácora en Error', eBitErr.message);
				}
			}

			// Enviar correo de error
			try {
				var currentUserErr = runtime.getCurrentUser();
				var authorIdErr = (currentUserErr && currentUserErr.id > 0) ? currentUserErr.id : -5;
				var recipientsErr = obtenerDestinatarios(bitacoraId);

				var todayDate = new Date();
				var errDateStr = String(todayDate.getMonth() + 1).padStart(2, '0') + '/' + String(todayDate.getDate()).padStart(2, '0') + '/' + todayDate.getFullYear();

				var emailBodyError = `
					<div style="font-family: Arial, sans-serif; color: #333; max-width: 650px; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
						<div style="background-color: #c62828; color: #ffffff; padding: 18px 24px;">
							<h2 style="margin: 0; font-size: 20px;">Protano's Bakery - SFTP Invoice Transmission</h2>
							<p style="margin: 5px 0 0 0; font-size: 13px; opacity: 0.9;">Process Execution Alert</p>
						</div>
						<div style="padding: 24px;">
							<p style="font-size: 14px; line-height: 1.5; margin-top: 0; color: #c62828; font-weight: bold;">An error occurred during the invoice transmission to Flanigans SFTP.</p>
							<table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 20px 0;">
								<tr style="background-color: #f8f9fa; border-bottom: 2px solid #dee2e6;">
									<th style="padding: 10px 12px; text-align: left; color: #495057;">Parameter</th>
									<th style="padding: 10px 12px; text-align: left; color: #495057;">Details</th>
								</tr>
								<tr style="border-bottom: 1px solid #dee2e6;">
									<td style="padding: 10px 12px; font-weight: bold;">Status:</td>
									<td style="padding: 10px 12px;"><span style="background-color: #ffebee; color: #c62828; font-weight: bold; padding: 4px 10px; border-radius: 4px; display: inline-block;">✗ FAILED</span></td>
								</tr>
								<tr style="border-bottom: 1px solid #dee2e6;">
									<td style="padding: 10px 12px; font-weight: bold;">Execution Date:</td>
									<td style="padding: 10px 12px;">${errDateStr}</td>
								</tr>
								<tr style="border-bottom: 1px solid #dee2e6;">
									<td style="padding: 10px 12px; font-weight: bold;">Error Type / Code:</td>
									<td style="padding: 10px 12px; color: #c62828;">${err.name || 'Error'}</td>
								</tr>
								<tr style="border-bottom: 1px solid #dee2e6;">
									<td style="padding: 10px 12px; font-weight: bold;">Error Details:</td>
									<td style="padding: 10px 12px; word-break: break-all; background-color: #fff9f9; font-family: monospace; font-size: 12px;">${err.message || err.toString()}</td>
								</tr>
							</table>
							<p style="font-size: 13px; color: #555;">Please review the SFTP credentials, connection settings, or check the system logs in NetSuite for more details.</p>
							<hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
							<p style="font-size: 11px; color: #888; margin-bottom: 0;">This is an automated error alert generated by NetSuite. Please do not reply directly to this email.</p>
						</div>
					</div>
				`;

				if (recipientsErr.length > 0) {
					email.send({
						author: authorIdErr,
						recipients: recipientsErr,
						subject: `[Protano's SFTP] ✗ Failed - Flanigans Invoice Transmission (${errDateStr})`,
						body: emailBodyError
					});
					log.audit('Email Error Sent', `Failure notification sent to: ${recipientsErr.join(', ')}`);
				}
			} catch (eMailErr) {
				log.error('Error Sending Failure Email', eMailErr.message);
			}

			throw err;
		}
	}

	/**
	 * Destinatarios de las notificaciones: correo fijo de Protano's Bakery y,
	 * si la ejecución viene del formulario (hay bitácora), el usuario que la solicitó.
	 * @param {string|null} bitacoraId
	 * @returns {Array<string>}
	 */
	function obtenerDestinatarios(bitacoraId) {
		var destinatarios = [constantes.CONFIG_DEFAULT.EMAIL_NOTIFICACION];
		if (!bitacoraId) return destinatarios;
		try {
			var logData = search.lookupFields({
				type: constantes.RECORDS.LOG.ID,
				id: bitacoraId,
				columns: [constantes.RECORDS.LOG.FIELDS.USUARIO]
			});
			var usuario = logData[constantes.RECORDS.LOG.FIELDS.USUARIO];
			var usuarioId = (usuario && usuario.length > 0) ? usuario[0].value : null;
			if (usuarioId) {
				var empData = search.lookupFields({
					type: search.Type.EMPLOYEE,
					id: usuarioId,
					columns: ['email']
				});
				var correoUsuario = (empData.email || '').trim();
				var yaIncluido = destinatarios.some(function (d) { return d.toLowerCase() === correoUsuario.toLowerCase(); });
				if (correoUsuario && !yaIncluido) {
					destinatarios.push(correoUsuario);
				}
			}
		} catch (eDest) {
			log.error('Error Obteniendo Usuario de Bitácora', eDest.message);
		}
		return destinatarios;
	}

	return {
		execute: execute
	};
});
