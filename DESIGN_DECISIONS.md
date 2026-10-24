# Design Decisions

UI/UX decisions for Words and Words: what we chose and why. Architecture
(storage, data model, Tiptap internals) lives in `CLAUDE.md`; open ideas live
in `TODO.md`. Add to this file when a UI/UX decision is made or reversed.

## Principles

**Distraction-free.** The document is the point. Chrome stays small, quiet and
out of the text: no toolbar, no bubble menu, status shown as a dot rather than
words.

**Keyboard-first, command palette-centric.** The command sidebar (Cmd+Shift+P)
is the single, complete place to access every feature: formatting, settings,
navigation, export, comments, find/replace. New features go there first.

**Accelerators supplement, never replace.** Frequent actions also get faster
routes: right-click context menu, keyboard shortcuts (Cmd+B/I/F…), and
one-click Table of Contents navigation. Nothing is reachable _only_ through an
accelerator.

## Editor page layout

### Navigation bar (2026-10-24)

A fixed bar across the top of the editor page, on all screen sizes:
back button · document title · save-status dot · ⌘ button.

- **Why:** the back and ⌘ buttons used to float at the top corners, over the
  text. On phones and narrow windows the text ran underneath them.
- **Always visible**, not hide-on-scroll: predictable, and the space it covers
  is constant, so scrolling to search matches and comments can always
  leave that space clear.
- **⌘ toggles** the sidebar (open → close) and is highlighted while it's open.
- **Save status moved up** from the bottom status bar. The word count stayed
  at the bottom; we chose not to put it in the bar. Good to keep different things (word count/sync status) as separate UI elements.
- **History:** the first version (January 2026) had a top header with a
  formatting toolbar. It was removed when the toolbar and modal command
  palette were replaced by the command sidebar, leaving floating buttons. The
  bar now returns without a toolbar.

### Native window scrolling

The document scrolls with the window. There is no nested scroll container.
You get the native system scrollbar, normal scroll behavior, and a visible gap
on the right that the sidebar floats in without hiding the scrollbar.

### Command sidebar

- **Desktop (≥640px):** a floating island on the right, below the nav bar,
  with margins all round and rounded corners. It reads as a tool next to the
  page, not a pane that splits the screen.
- **The document makes room instead of being covered:** while the sidebar is
  open, the text shifts left just far enough to clear it, using spare space
  on the left first. It only gets narrower when the window is too small for
  both.
- **Phones (<640px):** a bottom sheet (45% of the viewport height). The
  document gets bottom padding so its end can scroll above the sheet. On
  Android the keyboard resizes the viewport (`interactiveWidget:
"resizes-content"`), so the sheet stays above it.
- **Motion:** it slides in and out in 200ms, in step with the document's
  shift. The sidebar stays on screen until the slide-out finishes, without a
  one-frame flash.
- **Modes:** commands, find / find & replace, font, variables, comments. Each
  mode is a panel within the same sidebar, not a separate dialog.

### Editor style

Two looks, set in the palette: **seamless** (text directly on the
background) and **page** (a white page on a grey canvas). One is a writing
surface; the other suggests a printed document.

### Table of Contents

Sits left of the text on wide screens (≥1024px), sticky below the nav bar.
One click jumps to a heading. If the heading is hidden inside a collapsed
section, that section opens first, so a click never lands on hidden text.
Toggled in the palette.

### Status bar

A small pill at the bottom center showing the word count; click it to
switch between words and characters. Turn it off in the palette.

### Save status

A coloured dot with a tooltip, not text: amber = unsaved, pulsing grey =
saving, green = saved, red = failed, faint = idle. It is quiet when things
are fine and visible when they aren't. Save failures always show; they are
never hidden. Turn it off in the palette.

## Scrolling to things

- Find and comments' "Go to text" center the target in the part of the screen
  you can see: below the nav bar and, on phones, above the bottom sheet. They
  only scroll when the target is off-screen.
- The text cursor and TOC jumps also stay clear of the nav bar, so the
  line you're working on never sits under it.
- If you turn on "reduce motion" in your system settings, scrolling jumps
  instead of animating, and transitions are effectively disabled.

## Commands and accelerators

- **No bubble menu** (removed February 2026). Every action it offered is
  available through shortcuts, the context menu or the palette. Removing it
  took away chrome that popped up over the text on every selection.
- **Context menu:** text formatting, headings, lists, alignment, inserting
  an image / table / link / variable, "Add Comment", and find & replace. "Add Comment" is always shown, not only when text
  is selected. Context-menu items that open the sidebar (comment, find)
  wait until the menu has closed, so the cursor lands in the sidebar's
  input field.
- **The selection stays visible** when focus moves to the sidebar or a
  menu. It's drawn in the operating system's own highlight colours, so it
  looks like a normal selection.
- **Shortcut labels must match the real bindings.** They have drifted apart
  before. The planned fix is one shared list of commands that drives the
  palette, context menu and shortcuts dialog.

## Comments

- **Adding:** select text → context menu "Add Comment", Cmd+Shift+M, or the
  palette. The comment input opens in the sidebar. If the cursor is already
  inside a commented passage, that comment's thread opens instead of a new
  comment being created.
- **Two-way link:** clicking highlighted text opens its thread; clicking a
  thread's "Go to text" scrolls to the passage. The active comment is
  highlighted in both places.
- **Cards:** each thread is a card. Long comments show one line until
  selected. Actions (Go to text, Reply, Resolve, Delete) are icon buttons with
  tooltips.
- **Keyboard:** arrow keys / Tab move through threads, left/right through a
  thread's actions, Enter expands.
- **Orphaned comments:** when the commented text is deleted, its comment moves to an
  "Orphaned" section ("text was deleted"). Reply and resolve are hidden there,
  and "Clean up all" removes them in one go. Comments aren't silently lost.
- **Hide comments:** the `showComments` setting hides highlights without
  deleting anything.

## Collapsible headings

A chevron appears in the left margin when you hover over a heading, outside
the text so it doesn't shift the line. Collapsed content is hidden. The
feature can be turned off in the palette. Title and Subtitle aren't
collapsible.

## Documents list (home page)

- **New document** asks for a title first; the document opens with that title
  already in its Title node.
- **Delete asks for confirmation.** Previously one click deleted with no
  undo. The delete button appears on hover, on keyboard focus, and always on
  touch screens, which have no hover.
- **Opening a document doesn't count as an edit.** It doesn't save, so the
  list's "last edited" order only changes when you actually write something.
- **Theme** (light / dark / system) is in a settings dialog here as well as in
  the palette.

## Saving

Auto-save runs 1s after you stop typing; Cmd+S saves immediately. Unsaved
changes are saved when you leave the page or the tab is hidden, so nothing is
lost by navigating away.

## Undecided

- **Fonts:** a picker exists, but the chosen font isn't saved with the
  document, and two of its fonts are never loaded.
- **Collapsible headings:** collapse state isn't remembered between sessions;
  finish properly or remove.
- **Link clicks:** following a link takes three steps. Options are listed in
  `TODO.md`.
