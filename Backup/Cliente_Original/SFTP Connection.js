/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/search', 'N/file', 'N/sftp', 'N/runtime'],
	function (search, file, sftp, runtime) {

	function execute(context) {
        var scriptObj = runtime.getCurrentScript();
		var tsvString = ''; // Initialize the TSV string
		var invoiceSearchObj = search.create({
			//type: "invoice",
            type: "transaction",
			filters:
			[
               ["type","anyof","CustInvc"], 
               "AND", 
               ["name","anyof","3809","3815","3827","3833","6148","3794","6125","3858","3864","3870","3789","3876","3888","3898","3908","6028","3926","3801","3846","3852","3882","3821","3839","3914","3920"], //Add in customer internal id as needed
               "AND",
               //["trandate","on","12/16/2024","12/16/2024"] //MM/DD/YYYY
               ["trandate","within","today"]
			],
            /**
            [
                ["internalidnumber","equalto","1507325"]
            ],**/
			columns:
			[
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
					formula: "CASE WHEN {mainline} = '*' THEN '' ELSE TO_CHAR(ROUND({rate} * NVL(TO_NUMBER({custcol4}), 1) * NVL(TO_NUMBER({custcol3}), 1), 2)) END", //TO_CHAR(ROUND(({rate}*NVL(TO_NUMBER({custcol4}),1)),2)) END",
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
        var csv = scriptObj.getParameter({name: 'custscript_erpg_resend_internal_ids'});

if (csv && typeof csv === "string" && csv.trim() !== "") {
    let csvarray = csv.split(",").map(item => item.trim());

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

		//invoiceSearchObj.filters = [search.createFilter({name: "internalid", operator: search.Operator.ANYOF, values: "1507325"})];
		var searchResultCount = invoiceSearchObj.runPaged().count;
		log.debug("invoiceSearchObj result count", searchResultCount);
		invoiceSearchObj.run().each(function (result) {
			// Build the TSV File
			// For each result, concatenate the values of each column, separated by a tab character (\t)
            var lineTypeIndicator = result.getValue({name: 'formulatext_linetypeind'});
            var venProdNo = result.getValue({name: 'formulatext_venprodno'});
            var blankColumn = result.getValue({name: 'formulatext_blank'});
            var poNoInvQty = result.getValue({name: 'formulatext_ponoinvqty'});
            var invPrice = result.getValue({name: 'formulatext_invprice'});
            var invNoCostPrice = result.getValue({name: 'formulatext_invnocostprice'});
            var invDate = result.getValue({name: 'formulatext_invdate'});
            var invoiceTotal = result.getValue({name: 'formulatext_invoice'});

            // Concatenate the row values, separated by tabs, and add a newline character at the end
            tsvString += lineTypeIndicator + '\t' + venProdNo + '\t' + blankColumn + '\t' + poNoInvQty + '\t' + invPrice + '\t' + invNoCostPrice + '\t' + invDate + '\t' + invoiceTotal + '\n';
            return true; // Continue iterating
		});

		var today = new Date();
		var dd = String(today.getDate()).padStart(2, '0');
		var mm = String(today.getMonth() + 1).padStart(2, '0'); //January is 0!
		var yyyy = today.getFullYear();

		today = mm + '' + dd + '' + yyyy;
		// Create a CSV file in the file cabinet
		var tsvFile = file.create({
			name: '009_Protanos_' + today + '.txt',
			fileType: file.Type.PLAINTEXT,
			contents: tsvString,
			folder: 1440652
		});

		var fileId = tsvFile.save();

		// Get SFTP credentials from script parameters
		
		var hostname = scriptObj.getParameter({
			name: 'custscript_erpg_sftp_hostname'
		});
		var username = scriptObj.getParameter({
			name: 'custscript_erpg_sftp_username'
		});
		var password = scriptObj.getParameter({
			name: 'custscript_erpg_sftp_password'
		});
		var port = scriptObj.getParameter({
			name: 'custscript_erpg_sftp_port'
		});
		//var hostKeyVar = "66.151.178.136 ecdsa-sha2-nistp384 AAAAE2VjZHNhLXNoYTItbmlzdHAzODQAAAAIbmlzdHAzODQAAABhBO0GzhXKX2LNTj3wrzwaMuXEW+Hca581i84wTaNG74Az8qBR/rWXPIXMBAFSA2Tvf8/e4fhL3urYaMvJe6soRdqGxa80/8Wl9evvN8oFrte2WFF+7Jk7NOap/Las1ZgsBw=="
        var hostKeyVar = "sftp.net-chef.com ecdsa-sha2-nistp384 AAAAE2VjZHNhLXNoYTItbmlzdHAzODQAAAAIbmlzdHAzODQAAABhBP06Ry+BsCkmmX1fwJmBOAjzsvfpQqnBUKeo07QhmsVqsUAczvVd+NfZq7VxzcllI4UZcxEYjnXttqzeqYuwjoNmNYE3aBFJfrFdTl0lwt6YRTsbCyWPc5WdyH1faF2WtQ=="
			// Set up SFTP connection
			var connection = sftp.createConnection({
				username: username,
				passwordGuid: password,
				hostKey: hostKeyVar,
				hostKeyType: 'ecdsa',
				url: hostname,
				port: 22,
				directory: '/inbound' // Set your directory path
			});
		log.debug('Got to create connection');

		// Upload the file
		connection.upload({
			file: tsvFile
		});
		log.debug('Got to after uploading file');
	}

	return {
		execute: execute
	};
});