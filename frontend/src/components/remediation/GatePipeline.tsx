import { useMemo, useState } from 'react'
import { CheckCircle, XCircle, Loader2, AlertTriangle, Shield, Check, FileCode2, Search, Wrench, Lock, ChevronDown, ChevronRight } from 'lucide-react'
import { Badge } from '../../components/ui'

interface Gate {
  id: string
  name: string
  icon: React.ReactNode
  description: string
  status: 'pending' | 'running' | 'passed' | 'failed' | 'blocked' | 'skipped'
  errors?: string[]
  latencyMs?: number
  details?: Record<string, unknown>
}

interface GatePipelineProps {
  gates: Gate[]
  compact?: boolean
  onGateClick?: (gate: Gate) => void
}

const GATE_CONFIG = [
  { id: 'gate1_validate', name: 'Validate', icon: <FileCode2 className="w-4 h-4" />, description: 'Terraform syntax validation' },
  { id: 'gate2_plan', name: 'Plan', icon: <Search className="w-4 h-4" />, description: 'Terraform plan analysis & destructive change detection' },
  { id: 'gate3_checkov', name: 'Checkov', icon: <Shield className="w-4 h-4" />, description: 'Static security analysis' },
  { id: 'gate4_opa', name: 'OPA', icon: <Lock className="w-4 h-4" />, description: 'Policy compliance verification' },
] as const

const statusConfig = {
  pending: { label: 'Pending', className: 'gate-pending', icon: null },
  running: { label: 'Running', className: 'gate-running', icon: <Loader2 className="w-3 h-3 animate-spin" /> },
  passed: { label: 'Passed', className: 'gate-passed', icon: <CheckCircle className="w-3 h-3" /> },
  failed: { label: 'Failed', className: 'gate-failed', icon: <XCircle className="w-3 h-3" /> },
  blocked: { label: 'Blocked', className: 'gate-blocked', icon: <AlertTriangle className="w-3 h-3" /> },
  skipped: { label: 'Skipped', className: 'gate-skipped', icon: null },
} as const

function CompactGateItem({ gate, index, onClick }: { gate: Gate; index: number; onClick: () => void }) {
  const status = statusConfig[gate.status]

  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-2 py-1.5 rounded-lg
        transition-colors
        ${status.className}
        ${gate.status === 'running' ? 'animate-pulse' : ''}
      `}
    >
      <span className={status.className.replace('gate-', '').replace('pending', '').replace('running', '').replace('passed', '').replace('failed', '').replace('blocked', '').replace('skipped', '')}>
        {status.icon}
      </span>
      <span className="text-xs font-medium truncate max-w-[100px]">{gate.name}</span>
      <span className="text-[10px] text-surface-500 ml-auto">{gate.latencyMs ? `${gate.latencyMs}ms` : '—'}</span>
    </button>
  )
}



export function GatePipeline({ gates, compact = false, onGateClick }: GatePipelineProps) {
  const sortedGates = useMemo(() => {
    const gateMap = new Map(gates.map(g => [g.id, g]))
    return GATE_CONFIG.map(config => gateMap.get(config.id) || { ...config, status: 'pending' as const })
  }, [gates])

  const overallStatus = useMemo(() => {
    if (sortedGates.some(g => g.status === 'failed')) return 'failed'
    if (sortedGates.some(g => g.status === 'blocked')) return 'blocked'
    if (sortedGates.some(g => g.status === 'running')) return 'running'
    if (sortedGates.every(g => g.status === 'passed' || g.status === 'skipped')) return 'passed'
    return 'pending'
  }, [sortedGates])

  if (compact) {
    return (
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {sortedGates.map((gate, idx) => (
          <CompactGateItem key={gate.id} gate={gate} index={idx} onClick={() => onGateClick?.(gate)} />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Pipeline Overview */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-surface-100">4-Gate Validation Pipeline</h3>
        <Badge
          variant={
            overallStatus === 'passed' ? 'success' :
            overallStatus === 'failed' ? 'danger' :
            overallStatus === 'running' ? 'info' :
            overallStatus === 'blocked' ? 'warning' : 'neutral'
          }
          size="sm"
        >
          {overallStatus.charAt(0).toUpperCase() + overallStatus.slice(1)}
        </Badge>
      </div>

      {/* Pipeline Visualization */}
      <div className="relative">
        {/* Connecting line */}
        <div className="absolute left-0 right-0 top-5 h-0.5 bg-[var(--color-border)]" aria-hidden="true" />
        
        <div className="relative flex items-start gap-4 px-2">
          {sortedGates.map((gate, idx) => (
            <GateNode
              key={gate.id}
              gate={gate}
              index={idx}
              total={sortedGates.length}
              onClick={() => onGateClick?.(gate)}
            />
          ))}
        </div>
      </div>

      {/* Gate Details */}
      <div className="space-y-3 mt-4">
        {sortedGates.map(gate => (
          <GateDetailsPanel key={gate.id} gate={gate} />
        ))}
      </div>
    </div>
  )
}

function GateNode({ gate, index, total, onClick }: { gate: Gate; index: number; total: number; onClick: () => void }) {
  const status = statusConfig[gate.status]

  return (
    <div className="relative flex flex-col items-center group" onClick={onClick}>
      {/* Status Circle */}
      <div className={`
        relative z-10 w-10 h-10 rounded-full flex items-center justify-center
        border-2 transition-all duration-300
        ${status.className}
        ${gate.status === 'running' ? 'animate-pulse' : ''}
        ${gate.status === 'passed' ? 'bg-emerald-500/10' : ''}
        ${gate.status === 'failed' ? 'bg-red-500/10' : ''}
        ${gate.status === 'blocked' ? 'bg-amber-500/10' : ''}
      `}>
        {status.icon || (
          <span className="w-4 h-4" style={{ color: 'currentColor' }}>
            {gate.icon}
          </span>
        )}
      </div>

      {/* Connecting line to next gate */}
      {index < total - 1 && (
        <div className="absolute left-1/2 top-10 w-0.5 h-[calc(100%-20px)] bg-[var(--color-border)]" aria-hidden="true" />
      )}

      {/* Label */}
      <div className="mt-3 text-center w-24">
        <p className="text-xs font-medium text-surface-100">{gate.name}</p>
        <p className="text-[10px] text-surface-500 mt-0.5">{gate.latencyMs ? `${gate.latencyMs}ms` : '—'}</p>
      </div>

      {/* Tooltip / Click hint */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 px-2 py-1.5 bg-surface-900 rounded-lg text-xs text-surface-300 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
        Click for details
      </div>
    </div>
  )
}

function GateDetailsPanel({ gate }: { gate: Gate }) {
  const status = statusConfig[gate.status]
  const [expanded, setExpanded] = useState(false)

  if (gate.status === 'pending') return null

  return (
    <div className={`glass-card rounded-xl p-4 transition-all duration-200 ${gate.status === 'failed' || gate.status === 'blocked' ? 'border-red-500/30' : ''}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full px-2 py-2 rounded-lg hover:bg-surface-800/50 transition-colors"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <span className={status.className}>
            {status.icon}
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-surface-100 truncate">{gate.name}</p>
            <p className="text-xs text-surface-400">{gate.description}</p>
          </div>
          <Badge variant={gate.status === 'passed' ? 'success' : gate.status === 'failed' ? 'danger' : gate.status === 'blocked' ? 'warning' : gate.status === 'skipped' ? 'neutral' : 'info'} size="sm">
            {status.label}
          </Badge>
        </div>
        <ChevronDown className={`w-4 h-4 text-surface-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-[var(--color-border)] space-y-3 animate-slide-down">
          {gate.latencyMs && (
            <div className="flex items-center gap-2 text-sm text-surface-400">
              <span className="font-mono">{gate.latencyMs}ms</span>
              <span className="text-surface-500">latency</span>
            </div>
          )}
          
          {gate.errors && gate.errors.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              <p className="text-xs font-medium text-red-400 mb-2">Errors:</p>
              <ul className="space-y-1">
                {gate.errors.map((error, idx) => (
                  <li key={idx} className="text-xs text-red-300 font-mono truncate">{error}</li>
                ))}
              </ul>
            </div>
          )}

          {gate.details && Object.keys(gate.details).length > 0 && (
            <details className="group">
              <summary className="text-xs text-surface-400 cursor-pointer flex items-center gap-1">
                Details
                <ChevronDown className="w-3 h-3 transition-transform group-open:rotate-180" />
              </summary>
              <pre className="mt-2 p-3 bg-surface-950 rounded text-[10px] text-surface-300 overflow-x-auto">
                {JSON.stringify(gate.details, null, 2)}
              </pre>
            </details>
          )}
        </div>
      )}
    </div>
  )
}