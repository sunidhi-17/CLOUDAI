import { useState, useMemo } from 'react'
import { FileCode2, Copy, ChevronLeft, ChevronRight } from 'lucide-react'
import { Badge } from '../../components/ui'

interface HCLTabsProps {
  originalHcl: string
  patchedHcl: string
  fileName?: string
  onCopy?: (text: string) => void
}

export function HCLTabs({ originalHcl, patchedHcl, fileName = 'main.tf', onCopy }: HCLTabsProps) {
  const [activeTab, setActiveTab] = useState<'original' | 'patched' | 'diff'>('diff')
  const [copied, setCopied] = useState<'original' | 'patched' | null>(null)

  const tabs = [
    { id: 'original', label: 'Original', icon: <FileCode2 className="w-4 h-4" />, count: originalHcl.split('\n').length },
    { id: 'patched', label: 'Patched', icon: <FileCode2 className="w-4 h-4" />, count: patchedHcl.split('\n').length },
    { id: 'diff', label: 'Diff', icon: <FileCode2 className="w-4 h-4" />, count: 0 },
  ] as const

  const handleCopy = (text: string, type: 'original' | 'patched') => {
    navigator.clipboard.writeText(text)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
    onCopy?.(text)
  }

  const content = useMemo(() => {
    switch (activeTab) {
      case 'original':
        return originalHcl
      case 'patched':
        return patchedHcl
      case 'diff':
        return ''
      default:
        return ''
    }
  }, [activeTab, originalHcl, patchedHcl])

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Tab Bar */}
      <div className="flex items-center border-b border-[var(--color-border)] bg-surface-800/50 px-4">
        <div className="flex items-center gap-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'original' | 'patched' | 'diff')}
              className={`
                flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-t-lg
                transition-colors border-b-2 border-transparent
                ${activeTab === tab.id
                  ? 'text-brand-400 border-brand-500 bg-surface-800/50'
                  : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800/50'}
              `}
            >
              {tab.icon}
              {tab.label}
              <span className="ml-1 px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-surface-700 text-surface-300">
                {tab.count}
              </span>
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleCopy(originalHcl, 'original')}
            className={`btn-ghost btn-sm ${copied === 'original' ? 'bg-emerald-500/20 text-emerald-400' : ''}`}
            aria-label="Copy original HCL"
          >
            {copied === 'original' ? 'Copied!' : 'Copy Original'}
          </button>
          <button
            onClick={() => handleCopy(patchedHcl, 'patched')}
            className={`btn-ghost btn-sm ${copied === 'patched' ? 'bg-emerald-500/20 text-emerald-400' : ''}`}
            aria-label="Copy patched HCL"
          >
            {copied === 'patched' ? 'Copied!' : 'Copy Patched'}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="overflow-hidden">
        {activeTab === 'diff' ? (
          <DiffView originalHcl={originalHcl} patchedHcl={patchedHcl} />
        ) : (
          <CodeBlock
            code={content}
            language="hcl"
            fileName={fileName}
            showLineNumbers
            readOnly
          />
        )}
      </div>
    </div>
  )
}

function DiffView({ originalHcl, patchedHcl }: { originalHcl: string; patchedHcl: string }) {
  const originalLines = originalHcl.split('\n')
  const patchedLines = patchedHcl.split('\n')

  // Simple diff
  let prefixLen = 0
  while (prefixLen < originalLines.length && prefixLen < patchedLines.length && originalLines[prefixLen] === patchedLines[prefixLen]) {
    prefixLen++
  }

  let suffixLen = 0
  while (
    suffixLen < originalLines.length - prefixLen &&
    suffixLen < patchedLines.length - prefixLen &&
    originalLines[originalLines.length - 1 - suffixLen] === patchedLines[patchedLines.length - 1 - suffixLen]
  ) {
    suffixLen++
  }

  const result: Array<{ type: 'added' | 'removed' | 'unchanged'; content: string; oldLine?: number; newLine?: number }> = []

  for (let i = 0; i < prefixLen; i++) {
    result.push({ type: 'unchanged', content: originalLines[i], oldLine: i + 1, newLine: i + 1 })
  }

  const oldMiddle = originalLines.slice(prefixLen, originalLines.length - suffixLen)
  const newMiddle = patchedLines.slice(prefixLen, patchedLines.length - suffixLen)

  let i = 0, j = 0, oldLineNum = prefixLen + 1, newLineNum = prefixLen + 1
  while (i < oldMiddle.length || j < newMiddle.length) {
    if (i < oldMiddle.length && j < newMiddle.length && oldMiddle[i] === newMiddle[j]) {
      result.push({ type: 'unchanged', content: oldMiddle[i], oldLine: oldLineNum, newLine: newLineNum })
      i++; j++; oldLineNum++; newLineNum++
    } else if (j < newMiddle.length && (i >= oldMiddle.length || true)) {
      result.push({ type: 'added', content: newMiddle[j], newLine: newLineNum })
      j++; newLineNum++
    } else if (i < oldMiddle.length) {
      result.push({ type: 'removed', content: oldMiddle[i], oldLine: oldLineNum })
      i++; oldLineNum++
    }
  }

  for (let k = 0; k < suffixLen; k++) {
    const idx = originalLines.length - suffixLen + k
    result.push({ type: 'unchanged', content: originalLines[idx], oldLine: idx + 1, newLine: idx + 1 })
  }

  return (
    <div className="font-mono text-xs overflow-x-auto max-h-[500px]">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-[var(--color-border)] sticky top-0 bg-surface-800/50">
            <th className="text-left px-3 py-1 text-xs font-medium text-surface-400 uppercase tracking-wider w-16">Old</th>
            <th className="text-left px-3 py-1 text-xs font-medium text-surface-400 uppercase tracking-wider w-16">New</th>
            <th className="text-left px-3 py-1 text-xs font-medium text-surface-400 uppercase tracking-wider">Code</th>
          </tr>
        </thead>
        <tbody>
          {result.map((line, idx) => (
            <tr key={idx} className={line.type === 'added' ? 'bg-emerald-500/5' : line.type === 'removed' ? 'bg-red-500/5' : ''}>
              <td className="px-3 py-1 text-surface-500 select-none w-16 font-mono text-[10px]">
                {line.oldLine ?? ''}
              </td>
              <td className="px-3 py-1 text-surface-500 select-none w-16 font-mono text-[10px]">
                {line.newLine ?? ''}
              </td>
              <td className="px-3 py-1 whitespace-pre-wrap select-all">
                <span className={getLineClass(line.type)}>{line.content || ' '}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CodeBlock({ code, language = 'hcl', fileName, showLineNumbers = true, readOnly = true }: {
  code: string
  language?: string
  fileName?: string
  showLineNumbers?: boolean
  readOnly?: boolean
}) {
  const lines = code.split('\n')

  return (
    <div className="p-4 font-mono text-xs overflow-x-auto max-h-[500px]">
      {fileName && (
        <div className="flex items-center justify-between mb-2 text-xs text-surface-400">
          <span>{fileName}</span>
          <span>{lines.length} lines</span>
        </div>
      )}
      <pre className="m-0 select-all">
        {showLineNumbers && (
          <span className="select-none text-surface-500 mr-4 inline-block w-12 text-right pr-3 border-r border-[var(--color-border)]">
            {lines.map((_, i) => (
              <div key={i} className="h-5">{i + 1}</div>
            ))}
          </span>
        )}
        <code className="select-all">{lines.map((line, i) => (
          <div key={i} className="h-5">{line || ' '}</div>
        ))}</code>
      </pre>
    </div>
  )
}

function getLineClass(type: string): string {
  switch (type) {
    case 'added': return 'text-emerald-300'
    case 'removed': return 'text-red-300'
    default: return 'text-surface-300'
  }
}