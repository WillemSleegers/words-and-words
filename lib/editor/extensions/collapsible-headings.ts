import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet, EditorView } from '@tiptap/pm/view'

export interface CollapsibleHeadingsStorage {
  collapsedHeadings: Set<string>
  editorView: EditorView | null
}

// Generate a unique key for a heading based on its level and text
export function getHeadingKey(level: number, text: string, index: number): string {
  return `${level}-${index}-${text.slice(0, 50)}`
}

const collapsibleHeadingsPluginKey = new PluginKey('collapsibleHeadings')

const SVG_NS = 'http://www.w3.org/2000/svg'
// Lucide chevron-right / chevron-down
const CHEVRON_RIGHT_PATH = 'm9 18 6-6-6-6'
const CHEVRON_DOWN_PATH = 'm6 9 6 6 6-6'

// Builds the chevron toggle as plain DOM. Its decoration key includes the
// collapsed state, so ProseMirror creates a fresh widget whenever that state
// changes; each widget is owned by its editor's view and holds no state.
function createChevronWidget(
  key: string,
  isCollapsed: boolean,
  storage: CollapsibleHeadingsStorage,
  view: EditorView
): HTMLElement {
  const wrapper = document.createElement('span')
  wrapper.className = 'heading-collapse-wrapper'
  wrapper.setAttribute('contenteditable', 'false')

  const button = document.createElement('button')
  button.type = 'button'
  button.className = isCollapsed ? 'heading-collapse-toggle collapsed' : 'heading-collapse-toggle'
  button.setAttribute('aria-label', isCollapsed ? 'Expand section' : 'Collapse section')
  button.addEventListener('mousedown', (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (storage.collapsedHeadings.has(key)) {
      storage.collapsedHeadings.delete(key)
    } else {
      storage.collapsedHeadings.add(key)
    }
    view.dispatch(view.state.tr.setMeta('collapsibleHeadingsUpdate', true))
  })

  const svg = document.createElementNS(SVG_NS, 'svg')
  for (const [name, value] of Object.entries({
    width: '20',
    height: '20',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  })) {
    svg.setAttribute(name, value)
  }
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', isCollapsed ? CHEVRON_RIGHT_PATH : CHEVRON_DOWN_PATH)
  svg.append(path)
  button.append(svg)
  wrapper.append(button)

  return wrapper
}

export const CollapsibleHeadings = Extension.create<object, CollapsibleHeadingsStorage>({
  name: 'collapsibleHeadings',

  addStorage() {
    return {
      collapsedHeadings: new Set<string>(),
      editorView: null,
    }
  },

  addProseMirrorPlugins() {
    const storage = this.storage

    return [
      new Plugin({
        key: collapsibleHeadingsPluginKey,

        view: (view) => {
          storage.editorView = view
          return {
            destroy: () => {
              storage.editorView = null
            },
          }
        },

        props: {
          decorations: (state) => {
            const { doc } = state
            const decorations: Decoration[] = []

            // First pass: collect all headings with their positions and keys
            const headings: Array<{
              pos: number
              endPos: number
              level: number
              text: string
              key: string
            }> = []

            let headingIndex = 0
            doc.descendants((node, pos) => {
              if (node.type.name === 'heading') {
                const level = node.attrs.level as number
                const text = node.textContent
                const key = getHeadingKey(level, text, headingIndex)
                headings.push({
                  pos,
                  endPos: pos + node.nodeSize,
                  level,
                  text,
                  key,
                })
                headingIndex++
              }
            })

            // Second pass: add decorations
            headings.forEach((heading, idx) => {
              const isCollapsed = storage.collapsedHeadings.has(heading.key)

              // Add chevron widget at the start of the heading (only if heading has text)
              if (heading.text.length > 0) {
                decorations.push(
                  Decoration.widget(
                    heading.pos + 1,
                    (view) => createChevronWidget(heading.key, isCollapsed, storage, view),
                    {
                      side: -1,
                      key: `chevron-${heading.key}-${isCollapsed}`,
                      stopEvent: () => true,
                    }
                  )
                )
              }

              // If collapsed, hide all nodes until the next heading of same or higher level
              if (isCollapsed) {
                const nextSameLevelHeading = headings.find(
                  (h, i) => i > idx && h.level <= heading.level
                )
                const hideUntil = nextSameLevelHeading?.pos ?? doc.content.size

                // Find all nodes between this heading and the next one to hide
                doc.nodesBetween(heading.endPos, hideUntil, (node, nodePos) => {
                  if (nodePos >= heading.endPos && nodePos < hideUntil) {
                    decorations.push(
                      Decoration.node(nodePos, nodePos + node.nodeSize, {
                        class: 'collapsed-content',
                      })
                    )
                    return false // Don't descend into this node
                  }
                })
              }
            })

            return DecorationSet.create(doc, decorations)
          },
        },
      }),
    ]
  },
})
