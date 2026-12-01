// Apps Script: recibe el PDF y lo guarda en Google Drive.
var FOLDER_ID = "PEGAR_ID_DE_CARPETA_DRIVE";
var SHEET_ID = ""; // opcional: ID de una hoja de cálculo para registrar cada autorización
var MAX_BYTES = 5 * 1024 * 1024;

function doGet() {
  return ContentService.createTextOutput("ok");
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var filename = String(data.filename || "");
    if (!/\.pdf$/i.test(filename) || /[\\\/:*?"<>|\x00-\x1f]/.test(filename) || filename.length > 100) {
      throw new Error("Nombre de archivo inválido");
    }
    if (!data.pdfBase64) throw new Error("PDF faltante");
    var bytes = Utilities.base64Decode(data.pdfBase64);
    if (bytes.length > MAX_BYTES) throw new Error("Archivo demasiado grande");
    if (bytes.length < 4 || bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) {
      throw new Error("El archivo no es un PDF");
    }
    var meta = data.meta || {};
    var blob = Utilities.newBlob(bytes, "application/pdf", filename);
    var file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
    if (SHEET_ID) {
      SpreadsheetApp.openById(SHEET_ID).getSheets()[0].appendRow([
        new Date(), meta.id || "", meta.acudiente || "", meta.cedula || "", meta.menor || "",
        meta.docMenor || "", meta.telefono || "", file.getUrl()
      ]);
    }
    return json({ ok: true, id: meta.id || file.getId() });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
