/**
 * Parsea texto TSV/texto copiado desde Excel o Google Sheets en matriz de celdas.
 */
export function parseClipboardGrid(rawText: string): string[][] {
  const text = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const trimmedTrailing = text.endsWith("\n") ? text.slice(0, -1) : text;
  if (!trimmedTrailing) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < trimmedTrailing.length; i += 1) {
    const ch = trimmedTrailing[i];
    const next = trimmedTrailing[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"' && currentCell === "") {
      inQuotes = true;
    } else if (ch === "\t") {
      currentRow.push(currentCell);
      currentCell = "";
    } else if (ch === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  currentRow.push(currentCell);
  rows.push(currentRow);
  return rows;
}
