"use client"

import { useEffect, useRef, useState, use } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Command } from "lucide-react"
import { documentStorage, type Document } from "@/lib/documents"
import { EditorContent } from "@/components/editor/EditorContent"
import { useDocumentEditor } from "@/hooks/use-document-editor"
import { useAutoSave } from "@/hooks/use-auto-save"
import { KeyboardShortcutsDialog } from "@/components/editor/KeyboardShortcutsDialog"
import {
  CommandSidebar,
  type SidebarMode,
} from "@/components/editor/CommandSidebar"
import { VariablesDialog } from "@/components/editor/VariablesDialog"
import type { Comment, Variable } from "@/lib/documents/types"
import type { VariableNodeStorage } from "@/lib/editor/extensions/variable-node"
import type { CommentMarkStorage } from "@/lib/editor/extensions/comment-mark"
import { getExtensionStorage } from "@/lib/editor/storage"
import { useSettings } from "@/hooks/use-settings"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { TableOfContents } from "@/components/editor/TableOfContents"
import { StatusBar } from "@/components/editor/StatusBar"

interface EditorPageProps {
  params: Promise<{ id: string }>
}

export default function EditorPage({ params }: EditorPageProps) {
  const { id } = use(params)
  const router = useRouter()
  const [document, setDocument] = useState<Document | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showVariables, setShowVariables] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>("commands")
  const [addCommentMode, setAddCommentMode] = useState(false)
  const [commentFocusKey, setCommentFocusKey] = useState(0)
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null)
  const [saveError, setSaveError] = useState(false)
  const { settings, updateSettings } = useSettings()

  const handleCommentClick = (commentId: string) => {
    setActiveCommentId(commentId)
    setAddCommentMode(false)
    setSidebarOpen(true)
    setSidebarMode("comments")
  }

  function handleAddComment() {
    if (!editor) return

    // Check if cursor/selection is inside an existing comment
    const { from } = editor.state.selection
    const $from = editor.state.doc.resolve(from)
    let existingCommentId: string | null = null

    for (const node of [$from.nodeAfter, $from.nodeBefore]) {
      if (existingCommentId) break
      if (node?.isText) {
        const mark = node.marks.find((m) => m.type.name === "comment")
        if (mark) existingCommentId = mark.attrs.commentId as string
      }
    }

    if (existingCommentId) {
      setActiveCommentId(existingCommentId)
      setAddCommentMode(false)
    } else {
      setAddCommentMode(true)
      setCommentFocusKey((k) => k + 1)
    }
    setSidebarOpen(true)
    setSidebarMode("comments")
  }

  const editor = useDocumentEditor({
    onCommentClick: settings.showComments ? handleCommentClick : undefined,
  })

  useEffect(() => {
    async function loadDocument() {
      const doc = await documentStorage.get(id)
      if (!doc) {
        router.push("/")
        return
      }
      setDocument(doc)
      setIsLoading(false)
    }
    loadDocument()
  }, [id, router])

  // Load the document's content into the editor once both are ready. The editor
  // is the source of truth from here on, so we only seed it while still empty.
  // Loading isn't an edit, so it must not emit `update` (which would auto-save).
  useEffect(() => {
    if (editor && document && !editor.isDestroyed && editor.isEmpty) {
      editor.commands.setContent(document.content, { emitUpdate: false })
    }
  }, [editor, document])

  const { saveStatus, hasUnsavedChanges, saveNow } = useAutoSave({
    editor,
    document,
    onSaved: (updated) => {
      setSaveError(false)
      // Keep document state (and thus the title shown in the sidebar / list) in sync
      setDocument(updated)
    },
  })

  // A failed auto-save or metadata save surfaces as an error in the status bar
  const displaySaveStatus = saveError ? "error" : saveStatus

  // Keyboard shortcuts. Bind the listener once and read the latest handlers from
  // a ref, so it never needs rebinding (same pattern as the editor subscription
  // in useAutoSave — fresh closures without manual memoization).
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keyHandlerRef.current = (e: KeyboardEvent) => {
      // Save
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault()
        saveNow()
      }
      // Command palette with Cmd+Shift+P
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === "p") {
        e.preventDefault()
        setSidebarOpen(true)
        setSidebarMode("commands")
      }
      // Find with Cmd+F
      if ((e.metaKey || e.ctrlKey) && e.key === "f") {
        e.preventDefault()
        setSidebarOpen(true)
        setSidebarMode("find")
      }
      // Add comment with Cmd+Shift+M
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key === "m" &&
        settings.showComments
      ) {
        e.preventDefault()
        handleAddComment()
      }
    }
  })
  useEffect(() => {
    const handler = (e: KeyboardEvent) => keyHandlerRef.current(e)
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  async function handleVariablesChange(newVariables: Variable[]) {
    if (!document) return

    // Update editor storage so NodeViews can access current values
    if (editor && !editor.isDestroyed) {
      const storage = getExtensionStorage<VariableNodeStorage>(
        editor,
        "variable",
      )
      storage.variables = newVariables
      // Force re-render of all variable nodes
      editor.view.dispatch(editor.state.tr)
    }

    // Save to document
    try {
      await documentStorage.update(document.id, { variables: newVariables })
      setDocument({ ...document, variables: newVariables })
      setSaveError(false)
    } catch (error) {
      console.error("Failed to save variables", error)
      setSaveError(true)
    }
  }

  // Sync variables to editor storage when document loads
  useEffect(() => {
    if (editor && document && !editor.isDestroyed) {
      const storage = getExtensionStorage<VariableNodeStorage>(
        editor,
        "variable",
      )
      storage.variables = document.variables || []
    }
  }, [editor, document])

  async function handleCommentsChange(newComments: Comment[]) {
    if (!document) return

    // Update editor storage so marks can access comment data
    if (editor && !editor.isDestroyed) {
      const storage = getExtensionStorage<CommentMarkStorage>(editor, "comment")
      storage.comments = newComments
      // Force re-render to update resolved styling
      editor.view.dispatch(editor.state.tr)
    }

    // Save to document
    try {
      await documentStorage.update(document.id, { comments: newComments })
      setDocument({ ...document, comments: newComments })
      setSaveError(false)
    } catch (error) {
      console.error("Failed to save comments", error)
      setSaveError(true)
    }
  }

  // Sync comments to editor storage when document loads
  useEffect(() => {
    if (editor && document && !editor.isDestroyed) {
      const storage = getExtensionStorage<CommentMarkStorage>(editor, "comment")
      storage.comments = document.comments || []
    }
  }, [editor, document])

  function openSidebar(mode: SidebarMode = "commands") {
    setSidebarOpen(true)
    setSidebarMode(mode)
  }

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading document...</div>
      </div>
    )
  }

  return (
    <div
      className={`min-h-screen ${settings.editorStyle === "page" ? "bg-canvas" : "bg-background"}`}
    >
      {/* Floating navigation buttons (fixed to the viewport, above the scrolling
          document). top-6/x-6 lines the command button up exactly with the
          sidebar's close button, so opening the palette swaps them in place.
          A translucent backdrop keeps them legible when text scrolls beneath
          (on phones and narrow windows the text runs under them). */}
      <div className="fixed top-6 left-6 z-10 flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/")}
              className="size-8 bg-background/80 backdrop-blur-sm"
              aria-label="Back to documents"
            >
              <ArrowLeft className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>Back to documents</p>
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="fixed top-6 right-6 z-10">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => openSidebar("commands")}
              className="size-8 bg-background/80 backdrop-blur-sm"
              aria-label="Open command palette"
            >
              <Command className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>Commands (⌘⇧P)</p>
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Content flows in normal document flow, so the window provides the
          native system scrollbar (no nested scroll container). While the
          sidebar is open, the content shifts left to clear it (see
          .editor-layout in globals.css). */}
      <div
        className={`editor-layout mx-auto px-4 flex justify-center min-h-screen ${settings.showTableOfContents ? "with-toc" : ""} ${sidebarOpen ? "sidebar-open" : ""}`}
      >
        {/* Table of Contents - positioned to the left of content */}
        {settings.showTableOfContents && (
          <div className="hidden lg:block w-56 shrink-0 mr-4">
            <TableOfContents
              editor={editor}
              className="sticky top-0 max-h-[calc(100vh-3rem)] overflow-y-auto"
            />
          </div>
        )}
        <div
          className={`w-full max-w-3xl py-8 sm:p-8 ${settings.editorStyle === "page" ? "bg-background shadow-sm" : ""} ${!settings.showCollapsibleSections ? "collapsible-sections-disabled" : ""} ${!settings.showComments ? "comments-disabled" : ""}`}
        >
          <EditorContent
            editor={editor}
            onAddComment={settings.showComments ? handleAddComment : undefined}
            onFindReplace={() => {
              setSidebarOpen(true)
              setSidebarMode("find-replace")
            }}
            onInsertVariable={() => setShowVariables(true)}
          />
        </div>
      </div>

      {/* Command Sidebar - floating island on the right. Always rendered so it
          can animate itself out; it unmounts its content once closed. */}
      <CommandSidebar
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        mode={sidebarMode}
        onModeChange={setSidebarMode}
        editor={editor}
        settings={settings}
        onSettingsChange={updateSettings}
        onShowShortcuts={() => setShowShortcuts(true)}
        onShowVariables={() => setShowVariables(true)}
        documentTitle={document?.title || "Untitled"}
        documentFont={document?.font || "system"}
        variables={document?.variables || []}
        comments={document?.comments || []}
        onCommentsChange={handleCommentsChange}
        addCommentMode={addCommentMode}
        onAddCommentModeChange={setAddCommentMode}
        commentFocusKey={commentFocusKey}
        activeCommentId={activeCommentId}
        onActiveCommentIdChange={setActiveCommentId}
      />

      <StatusBar
        editor={editor}
        settings={settings}
        onSettingsChange={updateSettings}
        saveStatus={displaySaveStatus}
        hasUnsavedChanges={hasUnsavedChanges}
      />

      <KeyboardShortcutsDialog
        open={showShortcuts}
        onOpenChange={setShowShortcuts}
      />

      <VariablesDialog
        open={showVariables}
        onOpenChange={setShowVariables}
        variables={document?.variables || []}
        onVariablesChange={handleVariablesChange}
        editor={editor}
      />
    </div>
  )
}
