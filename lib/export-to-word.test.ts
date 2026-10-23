import { describe, expect, it } from "vitest"
import { Packer } from "docx"
import JSZip from "jszip"
import { buildWordDocument, getExportFilename } from "./export-to-word"

// Builds the .docx for `html` and returns its word/document.xml
async function documentXml(html: string): Promise<string> {
  const buffer = await Packer.toBuffer(buildWordDocument(html))
  const zip = await JSZip.loadAsync(buffer)
  return zip.file("word/document.xml")!.async("string")
}

// Text of each paragraph, in order
function paragraphTexts(xml: string): string[] {
  return Array.from(xml.matchAll(/<w:p>([\s\S]*?)<\/w:p>/g), ([, p]) =>
    Array.from(p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g), ([, t]) => t).join(""),
  )
}

describe("buildWordDocument", () => {
  it("exports the title and subtitle with their styles", async () => {
    const xml = await documentXml(
      '<div data-type="title">My Title</div><div data-type="subtitle">A subtitle</div><p>Body</p>',
    )
    expect(paragraphTexts(xml)).toEqual(["My Title", "A subtitle", "Body"])
    expect(xml).toContain('<w:pStyle w:val="Title"/>')
    expect(xml).toContain('<w:pStyle w:val="Subtitle"/>')
  })

  it("keeps nested list items separate from their parent item", async () => {
    const xml = await documentXml(
      "<ul><li><p>Parent</p><ul><li><p>Child</p></li></ul></li><li><p>Next</p></li></ul>",
    )
    expect(paragraphTexts(xml)).toEqual(["• Parent", "• Child", "• Next"])
  })

  it("numbers ordered lists from their start attribute", async () => {
    const xml = await documentXml('<ol start="3"><li><p>Three</p></li><li><p>Four</p></li></ol>')
    expect(paragraphTexts(xml)).toEqual(["3. Three", "4. Four"])
  })
})

describe("getExportFilename", () => {
  it("keeps accented characters", () => {
    expect(getExportFilename("Één café")).toBe("Één café.docx")
  })

  it("removes characters that filesystems reject", () => {
    expect(getExportFilename('a/b:c*d?"e<f>g|h\\i')).toBe("abcdefghi.docx")
  })

  it("falls back to 'document' for an empty title", () => {
    expect(getExportFilename(" / ")).toBe("document.docx")
  })
})
