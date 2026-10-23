import { afterEach, describe, expect, it } from "vitest"
import { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import { Title, Subtitle } from "./extensions/title-subtitle"
import { createDocumentContent, getDocumentTitle } from "./commands"

let editor: Editor | null = null

function makeEditor(content: string): Editor {
  editor = new Editor({
    extensions: [StarterKit, Title, Subtitle],
    content,
  })
  return editor
}

afterEach(() => {
  editor?.destroy()
  editor = null
})

describe("getDocumentTitle", () => {
  it("returns 'Untitled' when the editor is null", () => {
    expect(getDocumentTitle(null)).toBe("Untitled")
  })

  it("reads the text from the title node", () => {
    const e = makeEditor('<div data-type="title">My Great Doc</div><p>body</p>')
    expect(getDocumentTitle(e)).toBe("My Great Doc")
  })

  it("falls back to the first heading when there is no title node", () => {
    const e = makeEditor("<h1>Heading One</h1><p>body</p>")
    expect(getDocumentTitle(e)).toBe("Heading One")
  })

  it("prefers the title node over a heading", () => {
    const e = makeEditor(
      '<div data-type="title">Real Title</div><h1>A Heading</h1>',
    )
    expect(getDocumentTitle(e)).toBe("Real Title")
  })

  it("falls back to 'Untitled' for content with no title or heading", () => {
    const e = makeEditor("<p>just a paragraph</p>")
    expect(getDocumentTitle(e)).toBe("Untitled")
  })

  it("falls back when the title node is empty", () => {
    const e = makeEditor('<div data-type="title"></div><h1>Heading</h1>')
    expect(getDocumentTitle(e)).toBe("Heading")
  })
})

describe("createDocumentContent", () => {
  it("seeds a title node that getDocumentTitle reads back", () => {
    const e = makeEditor(createDocumentContent("Mijn verslag"))
    expect(getDocumentTitle(e)).toBe("Mijn verslag")
  })

  it("escapes HTML in the title", () => {
    const title = `<b>Q&A</b> "notes"`
    const e = makeEditor(createDocumentContent(title))
    expect(getDocumentTitle(e)).toBe(title)
  })

  it("leaves an empty paragraph after the title to write in", () => {
    const e = makeEditor(createDocumentContent("Doc"))
    expect(e.state.doc.childCount).toBe(2)
    expect(e.state.doc.child(1).type.name).toBe("paragraph")
  })
})
