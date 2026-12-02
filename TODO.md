# Next Up

- [ ] Add a navigation bar to the top of the editor page
  - Open questions: what goes in it (title, save status, palette button,
    document menu)? Fixed, or hide while scrolling/writing? Behavior on phones?
  - Floating buttons: back and ⌘ are fixed at `top-6`; the ⌘ button lines up
    with the sidebar's close button so opening the palette swaps them in place
    (`app/editor/[id]/page.tsx`). The bar likely replaces both
  - Sidebar: the floating island sits at `top-4`; decide whether it goes
    below the bar or over it (`CommandSidebar.tsx`)
  - Scrolling: `scrollPosIntoView` (`lib/editor/scroll.ts`) honors the root's
    `scroll-padding-top`, so a fixed bar only needs to set that for Find and
    comment "Go to text" to land below it
  - Table of contents is `sticky top-0`; needs to sit below the bar
  - Phones: fit with the bottom sheet, the translucent button backdrops, and
    the `.editor-layout` padding/scroll-padding rules in `globals.css`
  - `StatusBar` (save status, word count) floats at the bottom; candidates to
    move into the bar

# To Think About

- [ ] Link click behavior is awkward
  - Current: `openOnClick: false` + `enableClickSelection: true`
  - Single click on link selects it (inconsistent with regular text which needs double-click)
  - To follow a link: click → click link icon → click Open button (3 steps)
  - Options considered:
    1. `openOnClick: true` - but then double-click to select doesn't work (first click navigates away)
    2. Show "Open" button directly in bubble menu when on a link (2 steps: double-click → click Open)
    3. Cmd/Ctrl+click to follow - but Tiptap doesn't have built-in support for this
  - Might need a custom click handler or accept the trade-off
- [ ] Can we wrap content of a header in a div element or something equivalent so we can handle collapsing content better (ie animate it better)?
- [ ] Improve selections; they are not always predictable

## Feature Ideas

### Text Formatting

- [ ] Text highlight/background color
- [ ] Font size control
- [ ] Superscript/subscript formatting
- [ ] Strikethrough (if not already available)
- [ ] Indent/outdent controls

### Document Management

- [ ] Document search/filter on documents page
- [ ] Document templates (start from pre-made templates)
- [ ] Duplicate document ("Save as Copy")
- [ ] Additional export formats (PDF, Markdown, HTML, plain text)
- [ ] Import documents from file

### Comments

- [ ] Handle orphaned comments when the annotated text is deleted
  - When text with a comment mark is removed, the comment data remains in the document's `comments` array
  - Should detect when a comment's mark no longer exists in the editor content and clean up (or flag) the orphaned comment
- [ ] Comment editing — allow editing existing comment/reply text
  - `updatedAt` field exists but is never used; show "edited" indicator
- [ ] Deeper threading — allow replies to replies (nested threads)
- [ ] Comment search/filter in the sidebar
- [ ] Rich text in comment/reply bodies (basic formatting: bold, italic, links)
- [ ] Have order of comments match order they appear in the text?
- [ ] Bulk operations (e.g. resolve all, delete resolved)

### Editor Features

- [ ] Paste as plain text (Cmd+Shift+V)
- [ ] Horizontal rule insertion via command palette
- [ ] Reading time estimate in stats
- [ ] Focus/zen mode (hide all UI except editor)
- [ ] Spell checking integration

### Table Improvements

- [ ] Insert/delete rows/columns from keyboard or command palette
- [ ] Merge cells support
- [ ] Better column width adjustment UI

## Code Improvements

### Code Review Findings (2026-05-29)

#### Bugs / Data Durability

- [x] **Document title is never persisted** — `getDocumentTitle()` derives the title from the title node (or first heading) and `useAutoSave` persists it alongside content; the loaded `document` state is refreshed from the saved result so the sidebar/list stay in sync.
- [x] **Save failures are swallowed silently** — auto-save now has an `error` status; variable/comment save failures `console.error` and surface a red error dot in the `StatusBar`.

#### Cleanup

- [x] Remove dead code (`FindReplaceBar.tsx`, `SidebarCommentThread.tsx`)
- [x] Update `CLAUDE.md` — structure tree refreshed, bubble-menu references removed, save architecture + storage helper + testing documented.

#### Lint (was 14 errors, 12 warnings → 6 errors, 5 warnings)

- [x] `no-this-alias` in `comment-mark.ts`
- [x] `jsx-a11y/alt-text` (2) — aliased lucide `Image` icon to `ImageIcon`
- [x] Unused vars (`collapsible-headings.ts`, `title-subtitle.ts`, `export-to-word.ts`)
- [x] Auto-save `refs` / `exhaustive-deps` errors — resolved by the save-flow rewrite
- [ ] Remaining 6 `set-state-in-effect` errors in `use-settings.ts`, `SidebarCommentsList.tsx`, `SidebarCommandList.tsx`, `KeyboardShortcutsDialog.tsx` — legitimate-but-flagged patterns (localStorage hydration, prop sync); needs careful per-case refactor
- [ ] 1 `exhaustive-deps` warning on the keyboard-shortcut effect in `page.tsx` (deps are now correct; `handleAddComment` identity churn) — optionally silence with the ref/subscription pattern

#### Testing

- [x] Vitest set up (`npm test`, jsdom + localStorage polyfill); 20 tests covering the localStorage adapter and `getDocumentTitle`
- [ ] Expand coverage: comment threading/orphan detection, variable resolution, Word export

### High Priority

- [x] Fix auto-save `useEffect` circular dependency — rewrote the save flow to be event-driven: the editor is the single source of truth and `useAutoSave` subscribes to its `update` event (no mirrored `content` state, no function-in-deps churn).

- [x] Create typed storage helper for extensions — `getExtensionStorage<T>(editor, name)` in `lib/editor/storage.ts`; all 17 `as unknown as {...}` casts removed.

### Medium Priority

- [ ] Add error boundaries around key components
  - Wrap CommandPalette, EditorContent with React error boundaries
  - Gracefully handle runtime errors instead of crashing the whole app

- [ ] Optimize collapsible headings decoration performance
  - Currently walks entire document twice per decoration pass
  - Could combine into single pass

- [ ] Debounce Find & Replace regex matching
  - Currently recalculates on every keystroke
  - Could debounce for better performance with large documents

### Low Priority

- [ ] Animate collapsible headings
  - Currently instant (display: none)
  - Would need to wrap collapsed content in a single container for unified animation
  - ProseMirror decorations apply to individual nodes, making "slide up" effect complex

- [ ] Add loading skeletons
  - Replace "Loading document..." text with skeleton screens for better UX

- [ ] Add JSDoc comments to custom hooks
  - Document `useDocumentEditor` and `useSettings` for better IDE support
  - Location: `hooks/use-document-editor.ts`, `hooks/use-settings.ts`

- [ ] Extract heading key generation to utility
  - `getHeadingKey` logic exists in multiple places
  - Should be a single source of truth

## Accessibility

- [ ] Add labels to Find & Replace inputs (not just placeholders)
- [ ] Add skip-to-content link for keyboard navigation
- [ ] Ensure sufficient color contrast for search highlights
- [ ] Add aria-labels to TOC buttons
