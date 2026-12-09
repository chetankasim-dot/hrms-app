// A spreadsheet runs a cell that starts with = + - or @ as a formula. A name such as
// "=1+1" must open as text, so those cells get a quote in front.
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value)
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s
  if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'
  return s
}

// The first character is a byte order mark, so Excel reads the file as UTF-8.
export function toCsv(header: string[], rows: unknown[][]): string {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(","))
  return "\uFEFF" + lines.join("\r\n") + "\r\n"
}