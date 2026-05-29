# Words and Words

A minimal, distraction-free text editor.

## Tech Stack

- **Framework**: Next.js 16 (App Router) with React Compiler
- **Editor**: Tiptap v3
- **Styling**: Tailwind CSS 4 with OKLCH colors
- **Components**: shadcn/ui

Entry points: `app/editor/[id]/page.tsx` (editor), `app/page.tsx` (document list).
Custom Tiptap extensions live in `lib/editor/extensions/`; document storage in
`lib/documents/`. Use the filesystem to discover the rest — this file documents
*decisions*, not the file tree.

## Design Philosophy

**Keyboard-first, command palette-centric.** The command sidebar (Cmd+Shift+P)
is the single, complete place to access every feature — formatting, settings,
navigation, export, comments, find/replace. New features belong there first.

Frequent actions also get accelerators (these supplement, never replace, the
palette): right-click context menu, keyboard shortcuts (Cmd+B/I/F…), and
one-click Table of Contents navigation.

## Design Decisions

### Layout

- Floating back button (top-left), command button (top-right)
- Optional Table of Contents sidebar left of content (lg+ screens)
- Editor content centered, max-width 3xl
- Word/character counter + save status fixed bottom-center (`StatusBar`)

### Settings

Stored in localStorage (`lib/settings.ts`): `theme`, `showCounter`/`counter`,
`showTableOfContents`, `editorStyle` (seamless/page), `showCollapsibleSections`,
`showComments`, `showSaveStatus`.

### Saving & Persistence

The **Tiptap editor is the single source of truth for content** — its HTML is
never mirrored into React state. `hooks/use-auto-save.ts` subscribes to the
editor's `update` event and debounces a save (1s), reading `editor.getHTML()`
and the derived title (`getDocumentTitle`) at save time. Cmd+S → `saveNow()`.
Save status (`idle/saving/saved/error`) shows in `StatusBar`; failures surface
as an error dot, never swallowed.

This is deliberately event-driven: "save after an edit" is an event, so it lives
in an editor subscription, not an effect watching mirrored state.

Documents are in browser localStorage (`lib/documents/`), will move to a DB later.

### Comments

Text-anchored comments with threaded replies, managed via the CommandSidebar:

- **Comment Mark**: Tiptap Mark (`comment-mark.ts`) wrapping text in `<span data-comment-id="..." class="comment-highlight">`
- **Data model**: Flat `Comment[]` on Document with `parentId` (null = root, string = reply)
- **Creation**: Select text → context menu "Add Comment" / Cmd+Shift+M / palette → sidebar input
- **Navigation**: Click highlighted text → sidebar thread; click thread → scrolls to text
- **Toggle**: `showComments` hides highlights via `.comments-disabled` CSS class

### Document Variables

Per-document placeholders in document metadata. Atom node (`variable-node.ts`)
stores `variableId` and resolves value at render time; shows `[Deleted Variable]`
if the referenced variable is removed.

### Title and Subtitle Nodes

Dedicated nodes (not headings) via `div[data-type="title|subtitle"]` to avoid
heading conflicts. Not collapsible.

### Collapsible Headings

Chevron toggle on hover; collapsed content hidden with `display: none`. Toggled
globally via `showCollapsibleSections`.

## Conventions

- **Tiptap storage**: read via `getExtensionStorage<T>(editor, name)` (`lib/editor/storage.ts`), never `editor.storage as unknown as {...}`.
- **Tiptap v3**: use `useEditorState` for reactive `editor.isActive()`; disable `link: false` in StarterKit when configuring Link separately.
- **React Compiler** (`reactCompiler: true`): **never add manual `useCallback`/`useMemo`** — that is the compiler's job. `react-hooks/exhaustive-deps` is not compiler-aware, so its *suggested* fix ("wrap in useCallback/useMemo") is always wrong here. But the warning itself usually points at a real issue, so fix it the right way instead of suppressing:
  - **Depend on what you use.** If an effect depends on a derived array/object but only reads one value out of it, derive that value during render and depend on the primitive (see `selectedThreadId` in `SidebarCommentsList`). This removes the warning *and* stops the effect re-running every render.
  - **Adjust-state-on-change** belongs during render (compare to a `prev*` state), not in an effect.
  - **Event subscriptions** that must read fresh values: bind once and read the latest handler from a ref (see `useAutoSave` and the keyboard listener in the editor page). Refs are fine — they aren't what the no-manual-memo rule targets.
  - Only leave a warning if none of the above apply and it's genuinely a compiler false-positive — and say so explicitly.
- **No timeout hacks**: don't use `setTimeout` to paper over render/ordering races — fix the root cause. Intentional time-based behavior (auto-save debounce, "Saved" indicator) is fine.
- **OKLCH colors**: use direct `oklch()` values, not relative `oklch(from var(...))` (limited browser support).
- **Tests**: Vitest (`npm test`), files next to code (`*.test.ts`), jsdom + `vitest.setup.ts` localStorage polyfill.
