import { describe, expect, it } from "vitest"
import { csvCell, toCsv } from "./csv"

describe("csvCell", () => {
  it("leaves plain text alone", () => {
    expect(csvCell("Asha Verma")).toBe("Asha Verma")
  })

  it("turns empty values into an empty cell", () => {
    expect(csvCell(null)).toBe("")
    expect(csvCell(undefined)).toBe("")
  })

  it.each(["=1+1", "+1", "-1", "@SUM(A1)"])("puts a quote in front of %s", (v) => {
    expect(csvCell(v)).toBe("'" + v)
  })

  it("does not change real numbers", () => {
    expect(csvCell(12)).toBe("12")
    expect(csvCell(-5)).toBe("-5")
  })

  it("quotes cells with commas, quotes and line breaks", () => {
    expect(csvCell("a,b")).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell("a\nb")).toBe('"a\nb"')
  })

  it("protects and quotes at once", () => {
    expect(csvCell("=1,2")).toBe("\"'=1,2\"")
  })
})

describe("toCsv", () => {
  it("starts with a byte order mark and uses CRLF line breaks", () => {
    expect(toCsv(["Name", "Team"], [["=1+1", "A"]])).toBe("\uFEFFName,Team\r\n'=1+1,A\r\n")
  })
})