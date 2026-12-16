import React, { useState } from 'react'
import './noteMarkdown.css'

export interface MarkdownRendererProps {
  markdown: string
  className?: string
  compact?: boolean
  emptyText?: string
}

const LANG_LABELS: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  jsx: 'JSX',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  py: 'Python',
  python: 'Python',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Shell',
  powershell: 'PowerShell',
  ps1: 'PowerShell',
  html: 'HTML',
  xml: 'XML',
  svg: 'SVG',
  css: 'CSS',
  scss: 'SCSS',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  md: 'Markdown',
  markdown: 'Markdown',
  sql: 'SQL',
  rust: 'Rust',
  rs: 'Rust',
  go: 'Go',
  java: 'Java',
  kotlin: 'Kotlin',
  swift: 'Swift',
  c: 'C',
  cpp: 'C++',
  vue: 'Vue',
}

const CALLOUT_LABELS: Record<string, { label: string; icon: string }> = {
  note: { label: '笔记', icon: '📝' },
  info: { label: '说明', icon: 'ℹ️' },
  tip: { label: '技巧', icon: '💡' },
  success: { label: '完成', icon: '✅' },
  important: { label: '重点', icon: '📌' },
  example: { label: '示例', icon: '🧪' },
  warning: { label: '注意', icon: '⚠️' },
  question: { label: '思考', icon: '❓' },
  caution: { label: '警惕', icon: '🚨' },
  bug: { label: '问题', icon: '🐞' },
  quote: { label: '摘录', icon: '💬' },
}

const CODE_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
  'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'finally', 'for',
  'from', 'function', 'if', 'implements', 'import', 'in', 'instanceof', 'interface',
  'let', 'new', 'of', 'package', 'private', 'protected', 'public', 'readonly', 'return',
  'static', 'super', 'switch', 'this', 'throw', 'try', 'type', 'typeof', 'var', 'void',
  'while', 'with', 'yield', 'as', 'satisfies', 'keyof', 'infer', 'def', 'elif', 'except',
  'lambda', 'nonlocal', 'pass', 'raise', 'fn', 'mut', 'pub', 'struct', 'impl', 'trait',
  'match', 'use', 'mod', 'where', 'select', 'insert', 'update', 'into', 'values', 'join',
  'left', 'right', 'inner', 'outer', 'group', 'order', 'by', 'limit', 'having', 'create',
  'table', 'alter', 'drop',
])

const CODE_LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity', 'None', 'True', 'False'])

const TOKEN_REGEX = new RegExp(
  [
    '(\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*|#(?![0-9a-fA-F]{3,8}\\b)[^\\n]*)', // 1: comment
    '(`(?:\\\\[\\s\\S]|[^`])*`|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\')', // 2: string
    '(\\b(?:0x[0-9a-fA-F]+|0b[01]+|\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)\\b)', // 3: number
    '(<\\/?[A-Za-z][\\w.-]*)', // 4: JSX / HTML tag open
    '(\\b[A-Za-z_$][\\w$]*\\b)', // 5: identifier / keyword
  ].join('|'),
  'g',
)

function highlightCode(code: string, rawLang: string): React.ReactNode {
  const lower = rawLang.toLowerCase()
  if (lower === 'text' || lower === 'plain' || lower === 'txt') return code

  const nodes: React.ReactNode[] = []
  let lastIndex = 0
  let key = 0
  TOKEN_REGEX.lastIndex = 0

  let match: RegExpExecArray | null
  while ((match = TOKEN_REGEX.exec(code)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(code.slice(lastIndex, match.index))
    }
    const full = match[0]
    if (match[1]) {
      nodes.push(<span key={key++} className="note-md-tok-comment">{full}</span>)
    } else if (match[2]) {
      nodes.push(<span key={key++} className="note-md-tok-string">{full}</span>)
    } else if (match[3]) {
      nodes.push(<span key={key++} className="note-md-tok-number">{full}</span>)
    } else if (match[4]) {
      nodes.push(<span key={key++} className="note-md-tok-tag">{full}</span>)
    } else if (match[5]) {
      if (CODE_KEYWORDS.has(full) || CODE_KEYWORDS.has(full.toLowerCase()) && lower === 'sql') {
        nodes.push(<span key={key++} className="note-md-tok-keyword">{full}</span>)
      } else if (CODE_LITERALS.has(full)) {
        nodes.push(<span key={key++} className="note-md-tok-boolean">{full}</span>)
      } else {
        const after = code.slice(match.index + full.length)
        if (/^\s*\(/.test(after)) {
          nodes.push(<span key={key++} className="note-md-tok-func">{full}</span>)
        } else if (/^[A-Z][\w$]*$/.test(full)) {
          nodes.push(<span key={key++} className="note-md-tok-type">{full}</span>)
        } else {
          nodes.push(full)
        }
      }
    } else {
      nodes.push(full)
    }
    lastIndex = match.index + full.length
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex))
  }
  return nodes
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const cleanLang = lang.trim().split(/\s+/)[0] || ''
  const displayLang = LANG_LABELS[cleanLang.toLowerCase()] ?? (cleanLang ? cleanLang.toUpperCase() : 'CODE')

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      const area = document.createElement('textarea')
      area.value = code
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      try {
        document.execCommand('copy')
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
      } finally {
        area.remove()
      }
    }
  }

  return (
    <div className="note-md-codeblock">
      <div className="note-md-codehead">
        <span className="note-md-codehead__left">
          <span className="stage-window-dots" aria-hidden="true">
            <i /><i /><i />
          </span>
          <span className="note-md-codelang">{displayLang}</span>
        </span>
        <button
          type="button"
          className="note-md-copy-btn"
          data-copied={copied || undefined}
          onClick={() => void handleCopy()}
          aria-label={copied ? '代码已复制' : '复制代码'}
        >
          {copied ? '✓ 已复制' : '复制'}
        </button>
      </div>
      <pre>
        <code>{highlightCode(code, cleanLang)}</code>
      </pre>
    </div>
  )
}

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (/^(https?:\/\/|mailto:|\/|#|\.\.?\/)/i.test(trimmed)) return true
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return false
  return true
}

function parseLinkTarget(text: string, startParen: number): { url: string; title?: string; endIndex: number } | null {
  if (text[startParen] !== '(') return null
  let depth = 1
  let i = startParen + 1
  let inQuotes: '"' | "'" | null = null

  while (i < text.length && depth > 0) {
    const ch = text[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (inQuotes) {
      if (ch === inQuotes) inQuotes = null
    } else if (ch === '"' || ch === "'") {
      inQuotes = ch
    } else if (ch === '(') {
      depth++
    } else if (ch === ')') {
      depth--
      if (depth === 0) break
    }
    i++
  }

  if (depth !== 0) return null
  const inner = text.slice(startParen + 1, i).trim()
  const titleMatch = inner.match(/^(\S+)\s+["']([^"']*)["']$/)
  if (titleMatch) {
    return { url: titleMatch[1], title: titleMatch[2], endIndex: i + 1 }
  }
  return { url: inner, endIndex: i + 1 }
}

function findMatchingBracket(text: string, startBracket: number): number {
  let depth = 1
  let i = startBracket + 1
  while (i < text.length && depth > 0) {
    if (text[i] === '\\') {
      i += 2
      continue
    }
    if (text[i] === '[') depth++
    else if (text[i] === ']') {
      depth--
      if (depth === 0) return i
    }
    i++
  }
  return -1
}

export function renderInline(text: string, keyPrefix = 'in'): React.ReactNode[] {
  const out: React.ReactNode[] = []
  let buffer = ''
  let i = 0
  let k = 0

  const flush = () => {
    if (buffer) {
      out.push(<React.Fragment key={`${keyPrefix}-t-${k++}`}>{buffer}</React.Fragment>)
      buffer = ''
    }
  }

  while (i < text.length) {
    const ch = text[i]

    // Escaped punctuation
    if (ch === '\\' && i + 1 < text.length && /[\\`*_{}[\]()#+\-.!|~>=]/.test(text[i + 1])) {
      buffer += text[i + 1]
      i += 2
      continue
    }

    // Inline code (`code` or ``code``)
    if (ch === '`') {
      let ticks = 1
      while (text[i + ticks] === '`') ticks++
      const fence = '`'.repeat(ticks)
      const closeIdx = text.indexOf(fence, i + ticks)
      if (closeIdx !== -1) {
        flush()
        let codeContent = text.slice(i + ticks, closeIdx)
        if (codeContent.length >= 2 && codeContent.startsWith(' ') && codeContent.endsWith(' ') && codeContent.trim()) {
          codeContent = codeContent.slice(1, -1)
        }
        out.push(
          <code key={`${keyPrefix}-c-${k++}`} className="note-md-inline-code">
            {codeContent}
          </code>,
        )
        i = closeIdx + ticks
        continue
      }
    }

    // Safe inline <kbd>...</kbd>
    if (ch === '<' && text.slice(i, i + 5).toLowerCase() === '<kbd>') {
      const closeKbd = text.toLowerCase().indexOf('</kbd>', i + 5)
      if (closeKbd !== -1 && closeKbd - (i + 5) <= 32) {
        flush()
        out.push(
          <kbd key={`${keyPrefix}-kbd-${k++}`} className="note-md-kbd">
            {text.slice(i + 5, closeKbd)}
          </kbd>,
        )
        i = closeKbd + 6
        continue
      }
    }

    // Inline image ![alt](url)
    if (ch === '!' && text[i + 1] === '[') {
      const closeBracket = findMatchingBracket(text, i + 1)
      if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
        const target = parseLinkTarget(text, closeBracket + 1)
        if (target && isSafeHref(target.url)) {
          flush()
          const alt = text.slice(i + 2, closeBracket)
          out.push(
            <img
              key={`${keyPrefix}-img-${k++}`}
              src={target.url}
              alt={alt}
              title={target.title}
              loading="lazy"
              className="note-md-img"
            />,
          )
          i = target.endIndex
          continue
        }
      }
    }

    // Link [label](url)
    if (ch === '[') {
      const closeBracket = findMatchingBracket(text, i)
      if (closeBracket !== -1 && text[closeBracket + 1] === '(') {
        const target = parseLinkTarget(text, closeBracket + 1)
        if (target && isSafeHref(target.url)) {
          flush()
          const label = text.slice(i + 1, closeBracket)
          const external = /^https?:\/\//i.test(target.url)
          out.push(
            <a
              key={`${keyPrefix}-a-${k++}`}
              href={target.url}
              title={target.title}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
              className={external ? 'note-md-link note-md-link--external' : 'note-md-link'}
            >
              {renderInline(label, `${keyPrefix}-al-${k}`)}
            </a>,
          )
          i = target.endIndex
          continue
        }
      }
    }

    // Bold + Italic ***text***
    if (text.startsWith('***', i)) {
      const closeIdx = text.indexOf('***', i + 3)
      if (closeIdx > i + 3) {
        flush()
        out.push(
          <strong key={`${keyPrefix}-bi-${k++}`} className="note-md-strong">
            <em className="note-md-em">{renderInline(text.slice(i + 3, closeIdx), `${keyPrefix}-bi-${k}`)}</em>
          </strong>,
        )
        i = closeIdx + 3
        continue
      }
    }

    // Bold **text** or __text__
    if (text.startsWith('**', i) || (text.startsWith('__', i) && (i === 0 || !/\w/.test(text[i - 1])))) {
      const marker = text.slice(i, i + 2)
      const closeIdx = text.indexOf(marker, i + 2)
      if (closeIdx > i + 2) {
        flush()
        out.push(
          <strong key={`${keyPrefix}-b-${k++}`} className="note-md-strong">
            {renderInline(text.slice(i + 2, closeIdx), `${keyPrefix}-b-${k}`)}
          </strong>,
        )
        i = closeIdx + 2
        continue
      }
    }

    // Strikethrough ~~text~~
    if (text.startsWith('~~', i)) {
      const closeIdx = text.indexOf('~~', i + 2)
      if (closeIdx > i + 2) {
        flush()
        out.push(
          <del key={`${keyPrefix}-del-${k++}`} className="note-md-del">
            {renderInline(text.slice(i + 2, closeIdx), `${keyPrefix}-del-${k}`)}
          </del>,
        )
        i = closeIdx + 2
        continue
      }
    }

    // Highlight ==text==
    if (text.startsWith('==', i) && text[i + 2] !== '=') {
      const closeIdx = text.indexOf('==', i + 2)
      if (closeIdx > i + 2 && text[closeIdx - 1] !== ' ') {
        flush()
        out.push(
          <mark key={`${keyPrefix}-mk-${k++}`} className="note-md-mark">
            {renderInline(text.slice(i + 2, closeIdx), `${keyPrefix}-mk-${k}`)}
          </mark>,
        )
        i = closeIdx + 2
        continue
      }
    }

    // Italic *text* or _text_ (avoiding snake_case words)
    if (
      (ch === '*' && text[i + 1] !== '*' && text[i + 1] !== ' ') ||
      (ch === '_' && text[i + 1] !== '_' && text[i + 1] !== ' ' && (i === 0 || !/[A-Za-z0-9]/.test(text[i - 1])))
    ) {
      let closeIdx = text.indexOf(ch, i + 1)
      while (closeIdx !== -1) {
        const prevNotSpace = text[closeIdx - 1] !== ' '
        const validBoundary = ch === '*' || closeIdx + 1 >= text.length || !/[A-Za-z0-9]/.test(text[closeIdx + 1])
        if (prevNotSpace && validBoundary) break
        closeIdx = text.indexOf(ch, closeIdx + 1)
      }
      if (closeIdx > i + 1) {
        flush()
        out.push(
          <em key={`${keyPrefix}-em-${k++}`} className="note-md-em">
            {renderInline(text.slice(i + 1, closeIdx), `${keyPrefix}-em-${k}`)}
          </em>,
        )
        i = closeIdx + 1
        continue
      }
    }

    // Bare URL https://...
    if ((ch === 'h' || ch === 'H') && /^https?:\/\/[^\s<]+/i.test(text.slice(i))) {
      const rawMatch = text.slice(i).match(/^https?:\/\/[^\s<]+/i)![0]
      let cleanUrl = rawMatch.replace(/[.,;:!?'"，。；：！？）》】]+$/, '')
      while (cleanUrl.endsWith(')') && (cleanUrl.match(/\(/g)?.length ?? 0) < (cleanUrl.match(/\)/g)?.length ?? 0)) {
        cleanUrl = cleanUrl.slice(0, -1)
      }
      if (cleanUrl.length > 8) {
        flush()
        out.push(
          <a
            key={`${keyPrefix}-url-${k++}`}
            href={cleanUrl}
            target="_blank"
            rel="noreferrer"
            className="note-md-link note-md-link--external"
          >
            {cleanUrl}
          </a>,
        )
        i += cleanUrl.length
        continue
      }
    }

    buffer += ch
    i++
  }

  flush()
  return out
}

function stripLeadingFrontmatter(lines: string[]): string[] {
  if (lines.length < 3 || lines[0].trim() !== '---') return lines
  let end = -1
  for (let i = 1; i < Math.min(lines.length, 30); i++) {
    if (lines[i].trim() === '---') {
      end = i
      break
    }
    if (!/^([\w-]+\s*:|\s+-\s+|\s*$|\s+#)/.test(lines[i])) {
      return lines
    }
  }
  return end !== -1 ? lines.slice(end + 1) : lines
}

function getIndent(line: string): number {
  let count = 0
  for (let i = 0; i < line.length; i++) {
    if (line[i] === ' ') count += 1
    else if (line[i] === '\t') count += 4
    else break
  }
  return count
}

const LIST_ITEM_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const TABLE_DELIM_RE = /^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/
const HR_RE = /^(?:-\s*){3,}$|^(?:\*\s*){3,}$|^(?:_\s*){3,}$/
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*$/
const FENCE_RE = /^(`{3,}|~{3,})(.*)$/
const STANDALONE_IMG_RE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)$/

function splitTableRow(rawLine: string): string[] {
  const trimmed = rawLine.trim().replace(/^\|/, '').replace(/\|$/, '')
  const cells: string[] = []
  let current = ''
  let inCode = false
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]
    if (ch === '\\' && i + 1 < trimmed.length) {
      if (trimmed[i + 1] === '|') {
        current += '|'
        i++
        continue
      }
    }
    if (ch === '`') {
      inCode = !inCode
      current += ch
      continue
    }
    if (ch === '|' && !inCode) {
      cells.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  cells.push(current.trim())
  return cells
}

interface RawListLine {
  indent: number
  ordered: boolean
  orderNum?: number
  content: string
  extraBlocks: string[]
}

function parseListItems(lines: string[], startIdx: number): { node: React.ReactNode; nextIdx: number } {
  const items: RawListLine[] = []
  let idx = startIdx

  while (idx < lines.length) {
    const line = lines[idx]
    const trimmed = line.trim()

    if (!trimmed) {
      // Look ahead: continue list only if next non-empty line is another list item or indented continuation
      let look = idx + 1
      while (look < lines.length && !lines[look].trim()) look++
      if (look >= lines.length) break
      const nextLine = lines[look]
      if (!LIST_ITEM_RE.test(nextLine) && getIndent(nextLine) < 2) break
      idx = look
      continue
    }

    if (HR_RE.test(trimmed) || HEADING_RE.test(trimmed)) break

    const match = line.match(LIST_ITEM_RE)
    if (match) {
      const indent = getIndent(match[1])
      const marker = match[2]
      const ordered = /^\d/.test(marker)
      items.push({
        indent,
        ordered,
        orderNum: ordered ? parseInt(marker, 10) : undefined,
        content: match[3],
        extraBlocks: [],
      })
      idx++
      continue
    }

    // Indented continuation line (or fenced code block) inside current list item
    if (items.length > 0 && getIndent(line) >= items[items.length - 1].indent + 2) {
      const stripWidth = items[items.length - 1].indent + 2
      const fenceMatch = trimmed.match(FENCE_RE)
      if (fenceMatch) {
        items[items.length - 1].extraBlocks.push(trimmed)
        idx++
        while (idx < lines.length && !lines[idx].trim().startsWith(fenceMatch[1])) {
          items[items.length - 1].extraBlocks.push(lines[idx].slice(Math.min(stripWidth, getIndent(lines[idx]))))
          idx++
        }
        if (idx < lines.length) {
          items[items.length - 1].extraBlocks.push(lines[idx].trim())
          idx++
        }
        continue
      }
      items[items.length - 1].extraBlocks.push(trimmed)
      idx++
      continue
    }

    break
  }

  function buildTree(pos: number, minIndent: number, keyBase: string): { element: React.ReactNode; nextPos: number } {
    const baseItem = items[pos]
    const ordered = baseItem.ordered
    const startNum = baseItem.orderNum ?? 1
    const baseIndent = baseItem.indent
    const children: React.ReactNode[] = []
    let hasTask = false
    let cursor = pos

    while (cursor < items.length) {
      const cur = items[cursor]
      if (cur.indent < minIndent) break
      // Different list type at exact same root level starts a sibling list
      if (cur.indent === baseIndent && cur.ordered !== ordered && children.length > 0) break

      if (cur.indent > baseIndent && children.length > 0) {
        const sub = buildTree(cursor, cur.indent, `${keyBase}-sub-${cursor}`)
        const prev = children[children.length - 1] as React.ReactElement<{ children?: React.ReactNode }>
        children[children.length - 1] = React.cloneElement(
          prev,
          undefined,
          prev.props.children,
          sub.element,
        )
        cursor = sub.nextPos
        continue
      }

      const taskMatch = cur.content.match(/^\[([ xX])\]\s+(.*)$/)
      let nestedSub: React.ReactNode = null
      const itemIdx = cursor
      cursor++

      while (cursor < items.length && items[cursor].indent > cur.indent) {
        const sub = buildTree(cursor, items[cursor].indent, `${keyBase}-n-${cursor}`)
        nestedSub = (
          <>
            {nestedSub}
            {sub.element}
          </>
        )
        cursor = sub.nextPos
      }

      const extraRendered = cur.extraBlocks.length > 0 ? parseBlocks(cur.extraBlocks, `${keyBase}-ex-${itemIdx}`) : null

      if (taskMatch) {
        hasTask = true
        const checked = taskMatch[1].toLowerCase() === 'x'
        children.push(
          <li key={`${keyBase}-li-${itemIdx}`} className="note-md-task-item">
            <span className="note-md-task-box" data-checked={checked || undefined} aria-hidden="true">
              {checked ? '✓' : ''}
            </span>
            <div className="note-md-li-body">
              <span className="note-md-task-text" data-checked={checked || undefined}>
                {renderInline(taskMatch[2], `${keyBase}-tk-${itemIdx}`)}
              </span>
              {extraRendered}
              {nestedSub}
            </div>
          </li>,
        )
      } else {
        children.push(
          <li key={`${keyBase}-li-${itemIdx}`}>
            {renderInline(cur.content, `${keyBase}-it-${itemIdx}`)}
            {extraRendered}
            {nestedSub}
          </li>,
        )
      }
    }

    const cls = `note-md-list ${ordered ? 'note-md-list--ol' : 'note-md-list--ul'}${hasTask ? ' note-md-list--tasks' : ''}`
    const element = ordered ? (
      <ol key={keyBase} className={cls} start={startNum !== 1 ? startNum : undefined}>
        {children}
      </ol>
    ) : (
      <ul key={keyBase} className={cls}>
        {children}
      </ul>
    )
    return { element, nextPos: cursor }
  }

  const outNodes: React.ReactNode[] = []
  let p = 0
  while (p < items.length) {
    const built = buildTree(p, items[p].indent, `list-${startIdx}-${p}`)
    outNodes.push(built.element)
    p = built.nextPos
  }

  return {
    node: outNodes.length === 1 ? outNodes[0] : <React.Fragment key={`lists-${startIdx}`}>{outNodes}</React.Fragment>,
    nextIdx: idx,
  }
}

function slugifyHeading(raw: string): string {
  return raw
    .replace(/[`*_~[\]()]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .slice(0, 64)
}

function parseBlocks(lines: string[], keyScope = 'b'): React.ReactNode[] {
  const blocks: React.ReactNode[] = []
  let idx = 0

  while (idx < lines.length) {
    const line = lines[idx]
    const trimmed = line.trim()

    if (!trimmed) {
      idx++
      continue
    }

    // Fenced code block (``` or ~~~)
    const fenceMatch = trimmed.match(FENCE_RE)
    if (fenceMatch) {
      const fence = fenceMatch[1]
      const lang = fenceMatch[2].trim()
      const codeLines: string[] = []
      idx++
      while (idx < lines.length && !lines[idx].trim().startsWith(fence)) {
        codeLines.push(lines[idx])
        idx++
      }
      if (idx < lines.length) idx++
      blocks.push(<CodeBlock key={`${keyScope}-code-${idx}`} lang={lang} code={codeLines.join('\n')} />)
      continue
    }

    // Headings (# .. ######)
    const headingMatch = trimmed.match(HEADING_RE)
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6
      const text = headingMatch[2]
      const Tag = `h${level}` as const
      blocks.push(
        <Tag
          key={`${keyScope}-h-${idx}`}
          id={slugifyHeading(text) || undefined}
          className={`note-md-h note-md-h${level}`}
        >
          {renderInline(text, `${keyScope}-h-${idx}`)}
        </Tag>,
      )
      idx++
      continue
    }

    // Horizontal rule
    if (HR_RE.test(trimmed)) {
      blocks.push(<hr key={`${keyScope}-hr-${idx}`} className="note-md-hr" />)
      idx++
      continue
    }

    // GFM Table
    if (trimmed.includes('|') && idx + 1 < lines.length && TABLE_DELIM_RE.test(lines[idx + 1])) {
      const header = splitTableRow(lines[idx])
      const alignCells = splitTableRow(lines[idx + 1])
      const aligns: Array<'left' | 'center' | 'right'> = alignCells.map((c) => {
        if (c.startsWith(':') && c.endsWith(':')) return 'center'
        if (c.endsWith(':')) return 'right'
        return 'left'
      })
      idx += 2
      const bodyRows: string[][] = []
      while (idx < lines.length && lines[idx].trim() && lines[idx].includes('|')) {
        bodyRows.push(splitTableRow(lines[idx]))
        idx++
      }
      blocks.push(
        <div key={`${keyScope}-tbl-${idx}`} className="note-md-table-wrap">
          <table className="note-md-table">
            <thead>
              <tr>
                {header.map((h, ci) => (
                  <th key={ci} style={{ textAlign: aligns[ci] ?? 'left' }}>
                    {renderInline(h, `${keyScope}-th-${idx}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((r, ri) => (
                <tr key={ri}>
                  {header.map((_, ci) => (
                    <td key={ci} style={{ textAlign: aligns[ci] ?? 'left' }}>
                      {renderInline(r[ci] ?? '', `${keyScope}-td-${idx}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    // Blockquotes & GitHub/Obsidian Callouts
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (idx < lines.length && lines[idx].trim().startsWith('>')) {
        quoteLines.push(lines[idx].trim().replace(/^>\s?/, ''))
        idx++
      }
      const firstLine = quoteLines[0] ?? ''
      const calloutMatch = firstLine.match(
        /^\[!(NOTE|INFO|TIP|SUCCESS|IMPORTANT|EXAMPLE|WARNING|QUESTION|CAUTION|BUG|QUOTE)\][+-]?(?:\s+(.*))?$/i,
      )
      if (calloutMatch) {
        const kind = calloutMatch[1].toLowerCase()
        const meta = CALLOUT_LABELS[kind] ?? CALLOUT_LABELS.note
        const customTitle = calloutMatch[2]?.trim()
        const bodyLines = quoteLines.slice(1)
        blocks.push(
          <aside key={`${keyScope}-cal-${idx}`} className="note-md-callout" data-kind={kind}>
            <div className="note-md-callout__head">
              <span aria-hidden="true">{meta.icon}</span>
              <span>{customTitle || meta.label}</span>
            </div>
            {bodyLines.length > 0 && (
              <div className="note-md-callout__body">
                {parseBlocks(bodyLines, `${keyScope}-calb-${idx}`)}
              </div>
            )}
          </aside>,
        )
      } else {
        blocks.push(
          <blockquote key={`${keyScope}-q-${idx}`} className="note-md-quote">
            {parseBlocks(quoteLines, `${keyScope}-qb-${idx}`)}
          </blockquote>,
        )
      }
      continue
    }

    // Unordered, Ordered, Nested & Task Lists
    if (LIST_ITEM_RE.test(line)) {
      const parsed = parseListItems(lines, idx)
      blocks.push(parsed.node)
      idx = parsed.nextIdx
      continue
    }

    // Standalone image figure
    const imgMatch = trimmed.match(STANDALONE_IMG_RE)
    if (imgMatch && isSafeHref(imgMatch[2])) {
      const [, alt, url, title] = imgMatch
      const caption = title || alt
      blocks.push(
        <figure key={`${keyScope}-fig-${idx}`} className="note-md-figure">
          <img src={url} alt={alt} title={title} loading="lazy" className="note-md-img" />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>,
      )
      idx++
      continue
    }

    // Multi-line paragraph
    const paraLines: string[] = [trimmed]
    idx++
    while (idx < lines.length) {
      const nextRaw = lines[idx]
      const nextTrim = nextRaw.trim()
      if (
        !nextTrim ||
        FENCE_RE.test(nextTrim) ||
        HEADING_RE.test(nextTrim) ||
        HR_RE.test(nextTrim) ||
        nextTrim.startsWith('>') ||
        LIST_ITEM_RE.test(nextRaw) ||
        STANDALONE_IMG_RE.test(nextTrim) ||
        (nextTrim.includes('|') && idx + 1 < lines.length && TABLE_DELIM_RE.test(lines[idx + 1]))
      ) {
        break
      }
      paraLines.push(nextTrim)
      idx++
    }

    blocks.push(
      <p key={`${keyScope}-p-${idx}`} className="note-md-p">
        {paraLines.map((pl, pi) => (
          <React.Fragment key={pi}>
            {pi > 0 && <br />}
            {renderInline(pl, `${keyScope}-p-${idx}-${pi}`)}
          </React.Fragment>
        ))}
      </p>,
    )
  }

  return blocks
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  markdown,
  className,
  compact = false,
  emptyText = '暂无正文内容。',
}) => {
  const normalized = markdown.replace(/\r\n/g, '\n')
  if (!normalized.trim()) {
    return <p className="note-md-empty">{emptyText}</p>
  }
  const lines = stripLeadingFrontmatter(normalized.split('\n'))
  const blocks = parseBlocks(lines)
  const rootClass = [
    'note-md-root',
    compact ? 'note-md-root--compact' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return <article className={rootClass}>{blocks}</article>
}

export const NoteMarkdown = MarkdownRenderer
