"use client"

import type { Editor } from "@tiptap/react"
import type { Settings } from "@/lib/settings"

interface StatusBarProps {
  editor: Editor | null
  settings: Settings
  onSettingsChange: (updates: Partial<Settings>) => void
}

export function StatusBar({
  editor,
  settings,
  onSettingsChange,
}: StatusBarProps) {
  if (!settings.showCounter || editor == null) return null

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10">
      <div className="flex items-center bg-background/80 backdrop-blur-sm px-3 py-1.5 rounded-full border">
        <button
          onClick={() =>
            onSettingsChange({
              counter: settings.counter === "words" ? "characters" : "words",
            })
          }
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {settings.counter === "words"
            ? `${editor.storage.characterCount.words()} words`
            : `${editor.storage.characterCount.characters()} characters`}
        </button>
      </div>
    </div>
  )
}
