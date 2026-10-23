"use client"

import { useEffect, useRef, useState } from "react"
import type { Editor } from "@tiptap/react"
import { documentStorage, type Document } from "@/lib/documents"
import { getDocumentTitle } from "@/lib/editor/commands"

const AUTO_SAVE_DELAY_MS = 1000
const SAVED_INDICATOR_MS = 2000

export type SaveStatus = "idle" | "saving" | "saved" | "error"

interface UseAutoSaveOptions {
  editor: Editor | null
  document: Document | null
  onSaved: (updated: Document) => void
}

/**
 * Persists the editor's content + derived title after edits.
 *
 * The editor is the single source of truth for content — we never mirror its
 * HTML into React state. Saving is driven by the editor's `update` *event*
 * (subscribed to in an effect, which is exactly what effects are for), not by
 * watching state. At save time we read the current HTML/title straight from the
 * editor, so there are no stale closures and no need to hand-memoize anything.
 */
export function useAutoSave({ editor, document, onSaved }: UseAutoSaveOptions) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle")
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // "Latest values" for the save, so the editor subscription below can stay
  // bound across renders without capturing stale document/onSaved references.
  // (This is the established pattern for event subscriptions — effectively a
  // hand-rolled useEffectEvent — not the same as memoizing render output.)
  const saveRef = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    saveRef.current = async () => {
      if (!editor || !document) return
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
      setSaveStatus("saving")
      try {
        const updated = await documentStorage.update(document.id, {
          content: editor.getHTML(),
          title: getDocumentTitle(editor),
        })
        onSaved(updated)
        setHasUnsavedChanges(false)
        setSaveStatus("saved")
      } catch (error) {
        console.error("Failed to save document", error)
        setSaveStatus("error")
      }
    }
  })

  // Subscribe to the editor's update event and debounce a save. Resetting the
  // timer on each edit is the intended debounce behavior.
  useEffect(() => {
    if (!editor) return

    const handleUpdate = () => {
      setHasUnsavedChanges(true)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      timeoutRef.current = setTimeout(() => saveRef.current(), AUTO_SAVE_DELAY_MS)
    }

    // Run a pending debounced save right away instead of dropping it, so edits
    // made just before leaving (Back button, closing the tab) are kept. Tiptap
    // destroys the editor on a later tick, so it is still readable here.
    const flush = () => {
      if (timeoutRef.current) saveRef.current()
    }

    editor.on("update", handleUpdate)
    window.addEventListener("pagehide", flush)
    return () => {
      editor.off("update", handleUpdate)
      window.removeEventListener("pagehide", flush)
      flush()
    }
  }, [editor])

  // Reset the "saved" indicator after a moment
  useEffect(() => {
    if (saveStatus === "saved") {
      const timeout = setTimeout(() => setSaveStatus("idle"), SAVED_INDICATOR_MS)
      return () => clearTimeout(timeout)
    }
  }, [saveStatus])

  const saveNow = () => saveRef.current()

  return { saveStatus, hasUnsavedChanges, saveNow }
}
