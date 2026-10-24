"use client"

import { useMemo } from "react"
import { useEditor } from "@tiptap/react"
import { extensions as baseExtensions } from "@/lib/editor"
import { CommentMark } from "@/lib/editor/extensions/comment-mark"

interface UseDocumentEditorOptions {
  content?: string
  onUpdate?: (content: string) => void
  onCommentClick?: (commentId: string) => void
}

export function useDocumentEditor({
  content = "",
  onUpdate,
  onCommentClick,
}: UseDocumentEditorOptions) {
  // Build extensions with the comment click handler
  const editorExtensions = useMemo(() => {
    // Filter out the default CommentMark and add configured one
    const filtered = baseExtensions.filter(ext => ext.name !== 'comment')
    return [
      ...filtered,
      CommentMark.configure({
        onCommentClick,
      }),
    ]
  }, [onCommentClick])

  const editor = useEditor({
    extensions: editorExtensions,
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onUpdate?.(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class: "tiptap-editor focus:outline-none py-8 sm:p-8",
      },
      // ProseMirror scrolls the selection into view (typing, TOC jumps) using
      // these instead of CSS scroll-padding. Keep it clear of the fixed nav
      // bar: 48px = --nav-height (3rem) in globals.css.
      scrollThreshold: { top: 48, bottom: 0, left: 0, right: 0 },
      scrollMargin: { top: 48 + 8, bottom: 5, left: 5, right: 5 },
    },
  })

  return editor
}
