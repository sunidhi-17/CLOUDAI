import { useState, useMemo } from 'react'
import { Copy, ChevronDown, ChevronUp, FileCode2 } from 'lucide-react'
import { Badge } from '../../components/ui'

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged'
  content: string
  lineNumber?: number
  oldLineNumber?: number
  newLineNumber?: number
}

interface DiffViewerProps {
  originalHcl: string
  patchedHcl: string
  fileName?: string
  showLineNumbers?: boolean
  contextLines?: number
  onCopy?: (text: string) => void
}

function parseDiff(original: string, patched: string): DiffLine[] {
  const originalLines = original.split('\n')
  const patchedLines = patched.split('\n')

  // Simple diff algorithm - find common prefix and suffix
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

  const result: DiffLine[] = []

  // Add unchanged prefix lines
  for (let i = 0; i < prefixLen; i++) {
    result.push({
      type: 'unchanged',
      content: originalLines[i],
      lineNumber: i + 1,
      oldLineNumber: i + 1,
      newLineNumber: i + 1,
    })
  }

  // Process the middle section
  const oldMiddle = originalLines.slice(prefixLen, originalLines.length - suffixLen)
  const newMiddle = patchedLines.slice(prefixLen, patchedLines.length - suffixLen)

  // Simple LCS-based diff for the middle section
  const dp: number[][] = Array(oldMiddle.length + 1).fill(null).map(() => Array(newMiddle.length + 1).fill(0))

  for (let i = oldMiddle.length - 1; i >= 0; i--) {
    for (let j = newMiddle.length - 1; j >= 0; j--) {
      if (oldMiddle[i] === newMiddle[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1]
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
  }

  let i = 0
  let j = 0
  let oldLineNum = prefixLen + 1
  let newLineNum = prefixLen + 1

  while (i < oldMiddle.length || j < newMiddle.length) {
    if (i < oldMiddle.length && j < newMiddle.length && oldMiddle[i] === newMiddle[j]) {
      result.push({
        type: 'unchanged',
        content: oldMiddle[i],
        oldLineNumber: oldLineNum,
        newLineNumber: newLineNum,
      })
      i++
      j++
      oldLineNum++
      newLineNum++
    } else if (j < newMiddle.length && (i >= oldMiddle.length || dp[i][j + 1] >= dp[i + 1][j])) {
      result.push({
        type: 'added',
        content: newMiddle[j],
        newLineNumber: newLineNum,
      })
      j++
      newLineNum++
    } else if (i < oldMiddle.length) {
      result.push({
        type: 'removed',
        content: oldMiddle[i],
        oldLineNumber: oldLineNum,
      })
      i++
      oldLineNum++
    }
  }

  // Add unchanged suffix lines
  for (let k = 0; k < suffixLen; k++) {
    const idx = originalLines.length - suffixLen + k
    result.push({
      type: 'unchanged',
      content: originalLines[idx],
      lineNumber: idx + 1,
      oldLineNumber: idx + 1,
      newLineNumber: idx + 1,
    })
  }

  return result
}

export function DiffViewer({
  originalHcl,
  patchedHcl,
  fileName = 'main.tf',
  showLineNumbers = true,
  contextLines = 3,
  onCopy,
}: DiffViewerProps) {
  const [viewMode, setViewMode] = useState<'unified' | 'split'>('unified')
  const [copied, setCopied] = useState<'original' | 'patched' | null>(null)

  const diffLines = useMemo(() => parseDiff(originalHcl, patchedHcl), [originalHcl, patchedHcl])

  // Filter to show only context around changes
  const filteredLines = useMemo(() => {
    if (contextLines < 0) return diffLines

    const changeIndices = diffLines
      .map((line, idx) => (line.type !== 'unchanged' ? idx : -1))
      .filter(idx => idx !== -1)

    if (changeIndices.length === 0) return diffLines

    const showIndices = new Set<number>()
    changeIndices.forEach(idx => {
      for (let i = Math.max(0, idx - contextLines); i <= Math.min(diffLines.length - 1, idx + contextLines); i++) {
        showIndices.add(i)
      }
    })

    return diffLines.filter((_, idx) => showIndices.has(idx))
  }, [diffLines, contextLines])

  const handleCopy = (text: string, type: 'original' | 'patched') => {
    navigator.clipboard.writeText(text)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
    onCopy?.(text)
  }

  const stats = useMemo(() => {
    return {
      added: diffLines.filter(l => l.type === 'added').length,
      removed: diffLines.filter(l => l.type === 'removed').length,
      unchanged: diffLines.filter(l => l.type === 'unchanged').length,
    };
  }, [diffLines]);

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3">
          <FileCode2 className="w-5 h-5 text-surface-400" aria-hidden="true" />
          <div>
            <p className="font-medium text-surface-100">{fileName}</p>
            <p className="text-xs text-surface-400">
              {stats.added} added, {stats.removed} removed, {stats.unchanged} unchanged
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" onClick={() => setViewMode('unified')} className={viewMode === 'unified' ? 'bg-brand-500/10' : ''}>
            Unified
          </Badge>
          <Badge variant="outline" onClick={() => setViewMode('split')} className={viewMode === 'split' ? 'bg-brand-500/10' : ''}>
            Split
          </Badge>
          <button
            onClick={() => handleCopy(patchedHcl, 'patched')}
            className={`btn-secondary btn-sm ${copied === 'patched' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : ''}`}
            aria-label="Copy patched HCL"
          >
            {copied === 'patched' ? 'Copied!' : 'Copy Patched'}
          </button>
          <button
            onClick={() => handleCopy(originalHcl, 'original')}
            className={`btn-secondary btn-sm ${copied === 'original' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : ''}`}
            aria-label="Copy original HCL"
          >
            {copied === 'original' ? 'Copied!' : 'Copy Original'}
          </button>
        </div>
      </div>

      {/* Diff Content */}
      <div className="overflow-x-auto max-h-[600px]">
        {viewMode === 'unified' ? (
          <UnifiedDiffView lines={filteredLines} showLineNumbers={showLineNumbers} />
        ) : (
          <SplitDiffView lines={filteredLines} showLineNumbers={showLineNumbers} />
        )}
      </div>
    </div>
  )
}

function UnifiedDiffView({ lines, showLineNumbers }: { lines: ReturnType<typeof parseDiff>; showLineNumbers: boolean }) {
  return (
    <div className="font-mono text-xs overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-[var(--color-border)]">
            {showLineNumbers && <th className="text-left px-3 py-1 text-xs font-medium text-surface-400 uppercase tracking-wider w-16">Old</th>}
            {showLineNumbers && <th className="text-left px-3 py-1 text-xs font-medium text-surface-400 uppercase tracking-wider w-16">New</th>}
            <th className="text-left px-3 py-1 text-xs font-medium text-surface-400 uppercase tracking-wider">Code</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, idx) => (
            <tr key={idx} className={line.type === 'added' ? 'bg-emerald-500/5' : line.type === 'removed' ? 'bg-red-500/5' : ''}>
              {showLineNumbers && (
                <td className="px-3 py-1 text-surface-500 select-none w-16 font-mono text-[10px]">
                  {line.oldLineNumber ?? ''}
                </td>
              )}
              {showLineNumbers && (
                <td className="px-3 py-1 text-surface-500 select-none w-16 font-mono text-[10px]">
                  {line.newLineNumber ?? ''}
                </td>
              )}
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

function SplitDiffView({ lines, showLineNumbers }: { lines: ReturnType<typeof parseDiff>; showLineNumbers: boolean }) {
  // Build separate old and new views
  const oldLines: DiffLine[] = []
  const newLines: DiffLine[] = []

  lines.forEach(line => {
    if (line.type === 'removed') {
      oldLines.push(line)
      newLines.push({ ...line, type: 'unchanged', content: '' })
    } else if (line.type === 'added') {
      oldLines.push({ ...line, type: 'unchanged', content: '' })
      newLines.push(line)
    } else {
      oldLines.push(line)
      newLines.push(line)
    }
  })

  return (
    <div className="grid grid-cols-2 gap-0">
      <div className="border-r border-[var(--color-border)]">
        <div className="p-2 bg-surface-800/50 border-b border-[var(--color-border)] font-medium text-xs text-surface-400">
          Original
        </div>
        <div className="font-mono text-xs max-h-[550px] overflow-y-auto">
          <table className="w-full border-collapse">
            <tbody>
              {oldLines.map((line, idx) => (
                <tr key={idx} className={line.type === 'removed' ? 'bg-red-500/10' : ''}>
                  {showLineNumbers && (
                    <td className="px-3 py-1 text-surface-500 select-none w-16 font-mono text-[10px]">
                      {line.oldLineNumber ?? ''}
                    </td>
                  )}
                  <td className="px-3 py-1 whitespace-pre-wrap select-all w-full">
                    <span className={getLineClass(line.type)}>{line.content || ' '}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <div className="p-2 bg-surface-800/50 border-b border-[var(--color-border)] font-medium text-xs text-surface-400">
          Patched
        </div>
        <div className="font-mono text-xs max-h-[550px] overflow-y-auto">
          <table className="w-full border-collapse">
            <tbody>
              {newLines.map((line, idx) => (
                <tr key={idx} className={line.type === 'added' ? 'bg-emerald-500/10' : ''}>
                  {showLineNumbers && (
                    <td className="px-3 py-1 text-surface-500 select-none w-16 font-mono text-[10px]">
                      {line.newLineNumber ?? ''}
                    </td>
                  )}
                  <td className="px-3 py-1 whitespace-pre-wrap select-all w-full">
                    <span className={getLineClass(line.type)}>{line.content || ' '}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function getLineClass(type: string): string {
  switch (type) {
    case 'added':
      return 'text-emerald-300'
    case 'removed':
      return 'text-red-300'
    default:
      return 'text-surface-300'
  }
}