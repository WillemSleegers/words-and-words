import type { EditorView } from '@tiptap/pm/view'

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Scrolls the window so document position `pos` is centered in the visible
 * area, unless it is already visible there. The window is the document's
 * scroller. The visible area excludes the root's scroll-padding: the top is
 * covered by the nav bar, and the bottom by the phone bottom sheet while open.
 */
export function scrollPosIntoView(view: EditorView, pos: number): void {
  const coords = view.coordsAtPos(pos)
  const style = getComputedStyle(document.documentElement)
  const visibleTop = parseFloat(style.scrollPaddingTop) || 0
  const visibleBottom = window.innerHeight - (parseFloat(style.scrollPaddingBottom) || 0)
  if (coords.top >= visibleTop && coords.bottom <= visibleBottom) return

  const visibleCenter = (visibleTop + visibleBottom) / 2
  const posCenter = (coords.top + coords.bottom) / 2
  window.scrollBy({
    top: posCenter - visibleCenter,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
}
