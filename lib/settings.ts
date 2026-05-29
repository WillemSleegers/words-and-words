export type CounterType = "words" | "characters"
export type EditorStyle = "seamless" | "page"

export interface Settings {
  theme: "light" | "dark" | "system"
  showCounter: boolean
  counter: CounterType
  showTableOfContents: boolean
  editorStyle: EditorStyle
  showCollapsibleSections: boolean
  showComments: boolean
  showSaveStatus: boolean
}

const STORAGE_KEY = "editor-settings"

const defaultSettings: Settings = {
  theme: "system",
  showCounter: false,
  counter: "words",
  showTableOfContents: false,
  editorStyle: "seamless",
  showCollapsibleSections: false,
  showComments: true,
  showSaveStatus: true,
}

// Settings behave as a small external store so components can read them via
// useSyncExternalStore — no mount effect, hydration-safe, and shared across
// every consumer. `cache` holds a stable snapshot reference (required by
// useSyncExternalStore) that only changes when settings actually change.
let cache: Settings | null = null
const listeners = new Set<() => void>()

function readFromStorage(): Settings {
  if (typeof window === "undefined") return defaultSettings

  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return defaultSettings

  try {
    return { ...defaultSettings, ...JSON.parse(stored) }
  } catch {
    return defaultSettings
  }
}

export function getSettings(): Settings {
  if (cache === null) cache = readFromStorage()
  return cache
}

/** Server/initial snapshot for useSyncExternalStore (hydration-safe). */
export function getServerSettings(): Settings {
  return defaultSettings
}

export function subscribeSettings(callback: () => void): () => void {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

export function saveSettings(settings: Settings): void {
  cache = settings
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  }
  listeners.forEach(listener => listener())
}
