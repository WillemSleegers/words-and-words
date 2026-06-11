'use client'

import { useEffect, type ReactNode } from 'react'
import type { Editor } from '@tiptap/react'
import type { Settings as SettingsType } from '@/lib/settings'
import type { Comment, FontFamily, Variable as VariableType } from '@/lib/documents/types'
import { SidebarCommandList } from './sidebar/SidebarCommandList'
import { SidebarFindReplace } from './sidebar/SidebarFindReplace'
import { SidebarFontPicker } from './sidebar/SidebarFontPicker'
import { SidebarVariableInsert } from './sidebar/SidebarVariableInsert'
import { SidebarCommentsList } from './sidebar/SidebarCommentsList'

export type SidebarMode = 'commands' | 'find' | 'find-replace' | 'font' | 'variables' | 'comments'

interface CommandSidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: SidebarMode
  onModeChange: (mode: SidebarMode) => void
  editor: Editor | null
  settings: SettingsType
  onSettingsChange: (updates: Partial<SettingsType>) => void
  onShowShortcuts: () => void
  onShowVariables: () => void
  documentTitle: string
  documentFont: FontFamily
  variables: VariableType[]
  comments: Comment[]
  onCommentsChange: (comments: Comment[]) => void
  addCommentMode: boolean
  onAddCommentModeChange: (addMode: boolean) => void
  commentFocusKey?: number
  activeCommentId?: string | null
  onActiveCommentIdChange?: (id: string | null) => void
}

export function CommandSidebar({
  open,
  onOpenChange,
  mode,
  onModeChange,
  editor,
  settings,
  onSettingsChange,
  onShowShortcuts,
  onShowVariables,
  documentTitle,
  documentFont,
  variables,
  comments,
  onCommentsChange,
  addCommentMode,
  onAddCommentModeChange,
  commentFocusKey,
  activeCommentId,
  onActiveCommentIdChange,
}: CommandSidebarProps) {
  // Handle escape key to close sidebar
  useEffect(() => {
    if (!open) return

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onOpenChange(false)
        editor?.commands.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onOpenChange, editor])

  if (!open) return null

  const close = () => onOpenChange(false)

  let content: ReactNode
  if (mode === 'find' || mode === 'find-replace') {
    content = (
      <SidebarFindReplace
        mode={mode}
        onModeChange={onModeChange}
        onClose={close}
        editor={editor}
      />
    )
  } else if (mode === 'font') {
    content = (
      <SidebarFontPicker
        onModeChange={onModeChange}
        onClose={close}
        editor={editor}
      />
    )
  } else if (mode === 'variables') {
    content = (
      <SidebarVariableInsert
        onModeChange={onModeChange}
        onClose={close}
        editor={editor}
        variables={variables}
      />
    )
  } else if (mode === 'comments') {
    content = (
      <SidebarCommentsList
        editor={editor}
        comments={comments}
        onCommentsChange={onCommentsChange}
        onBack={() => onModeChange('commands')}
        onClose={close}
        addMode={addCommentMode}
        onAddModeChange={onAddCommentModeChange}
        focusKey={commentFocusKey}
        activeCommentId={activeCommentId}
        onActiveCommentIdChange={onActiveCommentIdChange}
      />
    )
  } else {
    content = (
      <SidebarCommandList
        onModeChange={onModeChange}
        onClose={close}
        editor={editor}
        settings={settings}
        onSettingsChange={onSettingsChange}
        onShowShortcuts={onShowShortcuts}
        onShowVariables={onShowVariables}
        documentTitle={documentTitle}
        documentFont={documentFont}
        variables={variables}
        onAddComment={() => { onAddCommentModeChange(true); onModeChange('comments') }}
        onShowComments={() => { onAddCommentModeChange(false); onModeChange('comments') }}
      />
    )
  }

  // Single shared shell for every mode: positioning, chrome, and the enter
  // animation live here instead of being duplicated across each panel. A
  // floating island (margins all round) leaves the document's scrollbar visible
  // in the right-hand gap. Enter-only animation: closing unmounts instantly.
  return (
    <div className="fixed right-4 top-4 bottom-4 w-72 rounded-xl border bg-background flex flex-col shadow-lg z-20 overflow-hidden animate-in slide-in-from-right fade-in-0 duration-200">
      {content}
    </div>
  )
}
