import { afterEach, describe, expect, it } from "vitest"
import { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import { SearchHighlight } from "./search-highlight"

let editor: Editor | null = null

function makeEditor(content: string): Editor {
  editor = new Editor({ extensions: [StarterKit, SearchHighlight], content })
  return editor
}

afterEach(() => {
  editor?.destroy()
  editor = null
})

describe("replaceCurrentMatch", () => {
  it("replaces the first match", () => {
    const e = makeEditor("<p>cat and cat</p>")
    e.commands.setSearchTerm("cat")
    e.commands.replaceCurrentMatch("dog")
    expect(e.getHTML()).toBe("<p>dog and cat</p>")
  })

  it("deletes the match when the replacement is empty", () => {
    const e = makeEditor("<p>remove this word</p>")
    e.commands.setSearchTerm("this ")
    expect(e.commands.replaceCurrentMatch("")).toBe(true)
    expect(e.getHTML()).toBe("<p>remove word</p>")
  })

  it("keeps the formatting of the replaced text", () => {
    const e = makeEditor("<p>a <strong>bold</strong> word</p>")
    e.commands.setSearchTerm("bold")
    e.commands.replaceCurrentMatch("strong")
    expect(e.getHTML()).toBe("<p>a <strong>strong</strong> word</p>")
  })
})

describe("replaceAllMatches", () => {
  it("replaces every match", () => {
    const e = makeEditor("<p>cat, Cat and cat</p>")
    e.commands.setSearchTerm("cat")
    e.commands.replaceAllMatches("dog")
    expect(e.getHTML()).toBe("<p>dog, dog and dog</p>")
  })

  it("respects match case", () => {
    const e = makeEditor("<p>cat, Cat and cat</p>")
    e.commands.setSearchTerm("cat", true)
    e.commands.replaceAllMatches("dog")
    expect(e.getHTML()).toBe("<p>dog, Cat and dog</p>")
  })

  it("deletes every match when the replacement is empty", () => {
    const e = makeEditor("<p>um, so um, yes</p>")
    e.commands.setSearchTerm("um, ")
    expect(e.commands.replaceAllMatches("")).toBe(true)
    expect(e.getHTML()).toBe("<p>so yes</p>")
  })
})
