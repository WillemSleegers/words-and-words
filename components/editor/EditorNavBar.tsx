"use client"

import { ArrowLeft, Command } from "lucide-react"
import type { SaveStatus } from "@/hooks/use-auto-save"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface EditorNavBarProps {
  title: string
  onBack: () => void
  sidebarOpen: boolean
  onToggleSidebar: () => void
  showSaveStatus: boolean
  saveStatus: SaveStatus
  hasUnsavedChanges: boolean
}

/**
 * Fixed bar across the top of the editor page. Its height is --nav-height
 * (globals.css), which the document, TOC, sidebar and scroll-padding use to
 * stay clear of it.
 */
export function EditorNavBar({
  title,
  onBack,
  sidebarOpen,
  onToggleSidebar,
  showSaveStatus,
  saveStatus,
  hasUnsavedChanges,
}: EditorNavBarProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 h-(--nav-height) flex items-center gap-2 px-2 sm:px-4 border-b bg-background/80 backdrop-blur-sm">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="size-8 shrink-0"
            aria-label="Back to documents"
          >
            <ArrowLeft className="size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>Back to documents</p>
        </TooltipContent>
      </Tooltip>

      <h1 className="flex-1 min-w-0 truncate text-center text-sm font-medium">
        {title}
      </h1>

      <div className="flex items-center gap-1 shrink-0">
        {showSaveStatus && (
          <SaveIndicator
            saveStatus={saveStatus}
            hasUnsavedChanges={hasUnsavedChanges}
          />
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleSidebar}
              className={cn("size-8", sidebarOpen && "bg-muted")}
              aria-label="Command palette"
              aria-expanded={sidebarOpen}
            >
              <Command className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Commands (⌘⇧P)</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </header>
  )
}

function SaveIndicator({
  saveStatus,
  hasUnsavedChanges,
}: {
  saveStatus: SaveStatus
  hasUnsavedChanges: boolean
}) {
  const saveLabel =
    saveStatus === "error"
      ? "Save failed"
      : hasUnsavedChanges
        ? "Unsaved changes"
        : saveStatus === "saving"
          ? "Saving..."
          : "Saved"

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="flex items-center p-2" aria-live="polite" aria-label={saveLabel}>
          <span
            className={cn(
              "size-1.5 rounded-full transition-colors duration-300",
              saveStatus === "error" && "bg-red-500",
              saveStatus !== "error" && hasUnsavedChanges && "bg-amber-500",
              saveStatus !== "error" && !hasUnsavedChanges && saveStatus === "saving" && "bg-muted-foreground animate-pulse",
              saveStatus !== "error" && !hasUnsavedChanges && saveStatus === "saved" && "bg-green-500",
              saveStatus !== "error" && !hasUnsavedChanges && saveStatus === "idle" && "bg-muted-foreground/40"
            )}
          />
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <p>{saveLabel}</p>
      </TooltipContent>
    </Tooltip>
  )
}
