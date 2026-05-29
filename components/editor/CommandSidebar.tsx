'use client'

import { useEffect, useState, type ReactNode } from 'react'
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
  // Keep the panel mounted while it animates out, then unmount on animationend.
  // `rendered` is flipped on during render when opening (no effect needed) and
  // off only once the close animation has finished.
  const [rendered, setRendered] = useState(open)
  if (open && !rendered) setRendered(true)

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

  if (!rendered) return null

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

  // Single shared shell for every mode: positioning, chrome, and the enter/exit
  // animation live here instead of being duplicated across each panel. The
  // panel stays mounted while data-state="closed" plays the slide-out, then
  // unmounts when that animation ends.
  return (
    <div
      data-state={open ? 'open' : 'closed'}
      onAnimationEnd={e => {
        if (e.target === e.currentTarget && !open) setRendered(false)
      }}
      className="absolute right-0 top-0 bottom-0 w-72 border-l bg-background flex flex-col shadow-lg z-20 duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=closed]:fade-out-0"
    >
      {content}
    </div>
  )
}
