const SPREADSHEET_ID = "1pMhvF1wJyCM6I9546uP3fO28urTz9fKgKJADQxlaaQY";
const RESPONSE_HEADERS = [
  "Data/Hora",
  "Convidado Principal",
  "Acompanhantes",
  "Total",
];

/**
 * Recebe o RSVP enviado pelo site e acrescenta os dados à primeira aba da planilha.
 * Para usar: cole este arquivo no projeto Apps Script vinculado à planilha e publique
 * o projeto como um Web App.
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("A requisição não contém dados.");
    }

    const payload = JSON.parse(e.postData.contents);
    const mainName = String(payload.nomePrincipal || "").trim();

    if (!mainName) {
      throw new Error("O nome do convidado principal é obrigatório.");
    }

    const companions = Array.isArray(payload.acompanhantes)
      ? payload.acompanhantes.map((name) => String(name).trim()).filter(Boolean)
      : [];
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheets()[0];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(RESPONSE_HEADERS);
    }

    sheet.appendRow([
      new Date(),
      mainName,
      companions.join(", "),
      companions.length + 1,
    ]);

    return createJsonResponse({ status: "ok" });
  } catch (error) {
    console.error(error);
    return createJsonResponse({ status: "error", message: error.message });
  }
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
