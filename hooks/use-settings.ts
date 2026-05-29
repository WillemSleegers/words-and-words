'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import {
  getSettings,
  getServerSettings,
  saveSettings,
  subscribeSettings,
  type Settings,
} from '@/lib/settings'

export function useSettings() {
  const settings = useSyncExternalStore(
    subscribeSettings,
    getSettings,
    getServerSettings,
  )
  const { setTheme } = useTheme()

  // Keep next-themes in sync with our stored theme. setTheme is an external
  // system, so driving it from an effect is the intended use of effects.
  useEffect(() => {
    setTheme(settings.theme)
  }, [settings.theme, setTheme])

  function updateSettings(updates: Partial<Settings>) {
    saveSettings({ ...settings, ...updates })
  }

  return { settings, updateSettings }
}
