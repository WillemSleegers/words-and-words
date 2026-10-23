import type { Editor } from '@tiptap/react'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { getHeadingKey, type CollapsibleHeadingsStorage } from './extensions/collapsible-headings'
import { getExtensionStorage } from './storage'

export const fonts = [
  { id: 'system', label: 'System Default', fontFamily: 'system-ui, -apple-system, sans-serif', description: 'Uses your system font' },
  { id: 'inter', label: 'Inter', fontFamily: 'Inter, system-ui, sans-serif', description: 'Clean sans-serif' },
  { id: 'serif', label: 'Serif', fontFamily: 'Georgia, Times New Roman, serif', description: 'Classic serif' },
  { id: 'georgia', label: 'Georgia', fontFamily: 'Georgia, serif', description: 'Elegant serif' },
  { id: 'merriweather', label: 'Merriweather', fontFamily: 'Merriweather, Georgia, serif', description: 'Readable serif' },
  { id: 'mono', label: 'Monospace', fontFamily: 'ui-monospace, Cascadia Code, Source Code Pro, monospace', description: 'Fixed-width font' },
] as const

/**
 * Derives the document title from the editor's title node. Falls back to the
 * first heading, then to "Untitled". Used to keep `Document.title` (shown in the
 * documents list and metadata) in sync with the title typed in the editor.
 */
export function getDocumentTitle(editor: Editor | null): string {
  if (!editor) return "Untitled"

  let titleText = ""
  let firstHeadingText = ""

  editor.state.doc.descendants(node => {
    if (titleText) return false
    if (node.type.name === "title") {
      titleText = node.textContent.trim()
      return false
    }
    if (!firstHeadingText && node.type.name === "heading") {
      firstHeadingText = node.textContent.trim()
    }
  })

  return titleText || firstHeadingText || "Untitled"
}

/**
 * Initial HTML for a new document: a title node holding `title`, followed by an
 * empty paragraph to start writing in. Seeding the title node keeps the title
 * entered on creation, since `getDocumentTitle` derives it from the content.
 */
export function createDocumentContent(title: string): string {
  const escaped = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
  return `<div data-type="title">${escaped}</div><p></p>`
}

// Letters (including accented ones like é and ë), digits and underscores
const WORD_CHAR = /[\p{L}\p{M}\p{N}_]/u

/**
 * The range of the word containing (or touching) `pos`, or null when `pos` is
 * not next to a word character or not inside a textblock.
 */
export function getWordRangeAt(
  doc: ProseMirrorNode,
  pos: number,
): { from: number; to: number } | null {
  const $pos = doc.resolve(pos)
  const parent = $pos.parent
  if (!parent.isTextblock) return null

  const text = parent.textContent
  const offset = $pos.parentOffset
  let start = offset
  let end = offset
  while (start > 0 && WORD_CHAR.test(text[start - 1])) start--
  while (end < text.length && WORD_CHAR.test(text[end])) end++
  if (start === end) return null

  const base = pos - offset
  return { from: base + start, to: base + end }
}

export function getCurrentSectionInfo(editor: Editor | null) {
  if (!editor) return null

  const { doc, selection } = editor.state
  const cursorPos = selection.from

  const headings: Array<{
    pos: number
    endPos: number
    level: number
    text: string
    index: number
  }> = []

  let headingIndex = 0
  doc.descendants((node, pos) => {
    if (node.type.name === 'heading') {
      headings.push({
        pos,
        endPos: pos + node.nodeSize,
        level: node.attrs.level as number,
        text: node.textContent,
        index: headingIndex,
      })
      headingIndex++
    }
  })

  let currentHeading = null
  for (let i = headings.length - 1; i >= 0; i--) {
    if (headings[i].pos <= cursorPos) {
      currentHeading = headings[i]
      break
    }
  }

  if (!currentHeading) return null

  const key = getHeadingKey(currentHeading.level, currentHeading.text, currentHeading.index)
  const storage = getExtensionStorage<CollapsibleHeadingsStorage>(editor, 'collapsibleHeadings')
  const isCollapsed = storage?.collapsedHeadings?.has(key) ?? false

  return { heading: currentHeading, key, isCollapsed }
}

export function toggleCurrentSectionCollapse(editor: Editor | null) {
  const sectionInfo = getCurrentSectionInfo(editor)
  if (!sectionInfo || !editor) return

  const { heading, key } = sectionInfo
  const storage = getExtensionStorage<CollapsibleHeadingsStorage>(editor, 'collapsibleHeadings')

  if (storage) {
    if (storage.collapsedHeadings.has(key)) {
      storage.collapsedHeadings.delete(key)
    } else {
      storage.collapsedHeadings.add(key)
    }

    if (storage.editorView) {
      storage.editorView.dispatch(
        storage.editorView.state.tr.setMeta('collapsibleHeadingsUpdate', true)
      )
    }
  }

  editor.chain().focus().setTextSelection(heading.endPos - 1).run()
}
