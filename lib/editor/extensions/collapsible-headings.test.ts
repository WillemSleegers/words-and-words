import { afterEach, describe, expect, it } from "vitest"
import { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import { CollapsibleHeadings } from "./collapsible-headings"

const CONTENT = "<h2>Section</h2><p>Body text</p><h2>Next</h2>"

const editors: Editor[] = []

function makeEditor(): Editor {
  const editor = new Editor({
    element: document.createElement("div"),
    extensions: [StarterKit, CollapsibleHeadings],
    content: CONTENT,
  })
  editors.push(editor)
  return editor
}

afterEach(() => {
  editors.splice(0).forEach((e) => e.destroy())
})

function clickChevron(editor: Editor, index = 0) {
  const toggles = editor.view.dom.querySelectorAll(".heading-collapse-toggle")
  toggles[index].dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))
}

function isBodyCollapsed(editor: Editor): boolean {
  return editor.view.dom.querySelector("p")!.classList.contains("collapsed-content")
}

describe("CollapsibleHeadings", () => {
  it("collapses and expands a section from its chevron", () => {
    const editor = makeEditor()
    clickChevron(editor)
    expect(isBodyCollapsed(editor)).toBe(true)
    clickChevron(editor)
    expect(isBodyCollapsed(editor)).toBe(false)
  })

  it("updates the chevron's label with the collapsed state", () => {
    const editor = makeEditor()
    clickChevron(editor)
    const toggle = editor.view.dom.querySelector(".heading-collapse-toggle")!
    expect(toggle.getAttribute("aria-label")).toBe("Expand section")
    expect(toggle.classList.contains("collapsed")).toBe(true)
  })

  it("works in a second editor showing the same document (reopening it)", () => {
    const first = makeEditor()
    first.destroy()

    const second = makeEditor()
    clickChevron(second)
    expect(isBodyCollapsed(second)).toBe(true)
  })
})
