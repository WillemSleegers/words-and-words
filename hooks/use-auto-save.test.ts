import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, renderHook } from "@testing-library/react"
import { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import { localStorageAdapter } from "@/lib/documents/local-storage"
import type { Document } from "@/lib/documents"
import { useAutoSave } from "./use-auto-save"

let editor: Editor
let doc: Document

beforeEach(async () => {
  localStorage.clear()
  vi.useFakeTimers()
  doc = await localStorageAdapter.create("Doc", "<p>old</p>")
  editor = new Editor({ extensions: [StarterKit], content: doc.content })
})

afterEach(() => {
  editor.destroy()
  vi.useRealTimers()
})

function renderAutoSave() {
  return renderHook(() =>
    useAutoSave({ editor, document: doc, onSaved: () => {} }),
  )
}

async function storedContent() {
  return (await localStorageAdapter.get(doc.id))?.content
}

describe("useAutoSave", () => {
  it("saves after the debounce delay", async () => {
    renderAutoSave()
    act(() => {
      editor.commands.setContent("<p>new</p>", { emitUpdate: true })
    })
    expect(await storedContent()).toBe("<p>old</p>")

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(await storedContent()).toBe("<p>new</p>")
  })

  it("flushes a pending save on unmount instead of dropping it", async () => {
    const { unmount } = renderAutoSave()
    act(() => {
      editor.commands.setContent("<p>new</p>", { emitUpdate: true })
    })

    unmount()
    expect(await storedContent()).toBe("<p>new</p>")
  })

  it("flushes a pending save when the page is hidden", async () => {
    renderAutoSave()
    act(() => {
      editor.commands.setContent("<p>new</p>", { emitUpdate: true })
    })

    await act(async () => {
      window.dispatchEvent(new Event("pagehide"))
    })
    expect(await storedContent()).toBe("<p>new</p>")
  })

  it("does not save on unmount when nothing changed", async () => {
    const before = (await localStorageAdapter.get(doc.id))?.updatedAt
    const { unmount } = renderAutoSave()
    unmount()
    expect((await localStorageAdapter.get(doc.id))?.updatedAt).toEqual(before)
  })
})
