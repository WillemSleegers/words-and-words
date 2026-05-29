import type { Editor } from '@tiptap/core'

/**
 * Typed accessor for a Tiptap extension's storage.
 *
 * Tiptap types `editor.storage` as an untyped record, so reading a specific
 * extension's storage normally requires an `as unknown as { name: T }` cast at
 * every call site. This helper centralizes that cast in one place.
 *
 * @example
 *   const storage = getExtensionStorage<CommentMarkStorage>(editor, 'comment')
 */
export function getExtensionStorage<T>(
  editor: Pick<Editor, 'storage'>,
  name: string,
): T {
  return (editor.storage as unknown as Record<string, unknown>)[name] as T
}
