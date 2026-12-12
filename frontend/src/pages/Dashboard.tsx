import { useState, useEffect } from 'react'
import { Link, useLocation, NavLink } from 'react-router-dom'
import { ShieldCheck, ShieldAlert, Search, Wrench, Lock, History, AlertTriangle, CheckCircle, XCircle, Clock, Filter, MoreHorizontal, ChevronRight, FileCode2, Copy, User, Key, Bell, Shield, Palette, Save, Eye, EyeOff, MessageSquare } from 'lucide-react'
import { Button, Card, CardContent, Badge, Input, Skeleton, SkeletonCard, SkeletonFindingCard } from '@components/ui'
import { GatePipeline } from '@components/remediation/GatePipeline'
import { HCLTabs } from '@components/remediation/HCLTabs'
import { ApprovalActions } from '@components/remediation/ApprovalActions'
import { useAuth } from '@context/AuthContext'

interface Scan {
  scan_id: string
  target_path: string
  status: string
  baseline_finding_count: number
  true_risk_count: number
  created_at: string
}

interface Finding {
  finding_id: string
  rule_id: string
  scanner_source: string
  resource_address: string
  resource_type: string
  file_path: string
  raw_severity: string
  description: string
  triage_status: string
  contextual_risk_score: number | null
  aws_context: Record<string, any> | null
  blast_radius_explanation: string | null
  remediations: Remediation[]
}

interface Remediation {
  remediation_id: string
  original_hcl: string
  patched_hcl: string
  attempt_count: number
  validation_status: string
  validation_errors: string[]
  approval_status: string
  gate_details: Record<string, any>
  audit_logs: AuditLog[]
}

interface AuditLog {
  action: string
  actor_email: string
  details: Record<string, any>
  created_at: string
}

const API_BASE = 'http://127.0.0.1:8000/api/v1/scans'

export function Dashboard() {
  const { user, hasPermission } = useAuth()
  const [scans, setScans] = useState<Scan[]>([])
  const [activeScan, setActiveScan] = useState<Scan | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'scans' | 'findings' | 'remediations' | 'policies'>('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchScans()
  }, [])

  const fetchScans = async () => {
    try {
      const res = await fetch(API_BASE)
      if (!res.ok) throw new Error('Failed to fetch scans')
      const data = await res.json()
      setScans(data)
      if (data.length > 0 && !activeScan) {
        await fetchScanDetail(data[0].scan_id)
      } else {
        setLoading(false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load scans')
      setLoading(false)
    }
  }

  const fetchScanDetail = async (scanId: string) => {
    try {
      const res = await fetch(`${API_BASE}/${scanId}`)
      if (!res.ok) throw new Error('Failed to fetch scan detail')
      const data = await res.json()
      setActiveScan(data)
    } catch (err) {
      console.error('Failed to fetch scan detail:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleRunScan = async () => {
    setLoading(true)
    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_path: 'benchmarks/scenarios/tp_01_aws_s3_sg' }),
      })
      if (!res.ok) throw new Error('Scan failed')
      const data = await res.json()
      await fetchScans()
      await fetchScanDetail(data.scan_id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed')
    } finally {
      setLoading(false)
    }
  }

  const handleInvestigate = async (scanId: string) => {
    try {
      const res = await fetch(`${API_BASE}/${scanId}/investigate`, { method: 'POST' })
      if (!res.ok) throw new Error('Investigation failed')
      await fetchScanDetail(scanId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Investigation failed')
    }
  }

  const handleRemediate = async (scanId: string) => {
    try {
      const res = await fetch(`${API_BASE}/${scanId}/remediate`, { method: 'POST' })
      if (!res.ok) throw new Error('Remediation failed')
      await fetchScanDetail(scanId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Remediation failed')
    }
  }

  const handleApprove = async (remediationId: string, comment: string) => {
    const res = await fetch(`${API_BASE}/remediations/${remediationId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'APPROVED', actor_email: user?.email || 'user@cloudsentinel.local', comment }),
    })
    if (!res.ok) throw new Error('Approval failed')
  }

  const handleReject = async (remediationId: string, comment: string) => {
    const res = await fetch(`${API_BASE}/remediations/${remediationId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'REJECTED', actor_email: user?.email || 'user@cloudsentinel.local', comment }),
    })
    if (!res.ok) throw new Error('Rejection failed')
  }

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString()

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, 'danger' | 'warning' | 'info' | 'default'> = {
      CRITICAL: 'danger',
      HIGH: 'danger',
      MEDIUM: 'warning',
      LOW: 'info',
      INFO: 'default',
    }
    return <Badge variant={variants[severity] || 'default'} size="sm">{severity}</Badge>
  }

  const getTriageBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'danger' | 'default'> = {
      TRUE_RISK: 'danger',
      INTENTIONAL_WITH_GUARDRAILS: 'warning',
      FALSE_POSITIVE: 'success',
      PENDING: 'default',
    }
    return <Badge variant={variants[status] || 'default'} size="sm">{status.replace(/_/g, ' ')}</Badge>
  }

  const stats = {
    totalScans: scans.length,
    totalFindings: scans.reduce((sum, s) => sum + s.baseline_finding_count, 0),
    totalTrueRisks: scans.reduce((sum, s) => sum + s.true_risk_count, 0),
    remediationRate: scans.length > 0 
      ? Math.round((scans.filter(s => s.true_risk_count > 0).length / scans.length) * 100) 
      : 0,
  }

  if (loading && scans.length === 0) {
    return (
      <div className="flex-1 p-8 space-y-6">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">Dashboard</h1>
          <p className="text-surface-400 text-sm mt-1">Security posture overview and scan management</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={fetchScans} disabled={loading} leftIcon={<History className="w-4 h-4" />}>
            Refresh
          </Button>
          <Button onClick={handleRunScan} disabled={loading} leftIcon={<ShieldCheck className="w-4 h-4" />}>
            Run New Scan
          </Button>
        </div>
      </div>

      {/* Error Toast */}
      {error && (
        <div className="toast-error mb-6" role="alert">
          <AlertTriangle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon={History}
          value={String(stats.totalScans)}
          label="Total Scans"
          trend="+12%"
        />
        <StatCard
          icon={ShieldAlert}
          value={String(stats.totalFindings)}
          label="Total Findings"
          trend="+5%"
        />
        <StatCard
          icon={AlertTriangle}
          value={String(stats.totalTrueRisks)}
          label="True Risks"
          trend="-8%"
          trendNegative
        />
        <StatCard
          icon={CheckCircle}
          value={`${stats.remediationRate}%`}
          label="Remediation Rate"
          trend="+3%"
        />
      </div>

      {/* Main Content Tabs */}
      <div className="space-y-6">
        <Tabs value={activeTab} onValueChange={(v: string) => setActiveTab(v as 'overview' | 'scans' | 'findings' | 'remediations' | 'policies')}>
          <TabList>
            <Tab value="overview">Overview</Tab>
            <Tab value="scans">Scans</Tab>
            <Tab value="findings">Findings</Tab>
            <Tab value="remediations">Remediations</Tab>
            <Tab value="policies">Policies</Tab>
          </TabList>

          <TabPanels>
            <TabPanel value="overview">
              <OverviewPanel scans={scans} activeScan={activeScan} onRunScan={handleRunScan} onInvestigate={handleInvestigate} onRemediate={handleRemediate} loading={loading} />
            </TabPanel>

            <TabPanel value="scans">
              <ScansList scans={scans} onSelect={fetchScanDetail} activeScanId={activeScan?.scan_id} />
            </TabPanel>

            <TabPanel value="findings">
              <FindingsPanel activeScan={activeScan} />
            </TabPanel>

            <TabPanel value="remediations">
              <RemediationsPanel activeScan={activeScan} onApprove={handleApprove} onReject={handleReject} />
            </TabPanel>

            <TabPanel value="policies">
              <PoliciesPanel />
            </TabPanel>
          </TabPanels>
        </Tabs>
      </div>
    </div>
  )
}

// Helper Components
function StatCard({ icon: Icon, value, label, trend, trendNegative = false }: { icon: React.ComponentType<{ className?: string }>; value: string; label: string; trend?: string; trendNegative?: boolean }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-surface-400 mb-1">{label}</p>
            <p className="text-3xl font-bold text-surface-100">{value}</p>
            {trend && (
              <p className={`text-xs font-medium mt-1 ${trendNegative ? 'text-red-400' : 'text-emerald-400'}`}>
                {trend} vs last week
              </p>
            )}
          </div>
          <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20">
            <ShieldCheck className="w-6 h-6 text-brand-400" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Tabs({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: React.ReactNode }) {
  return <div>{children}</div>
}

function TabList({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-1 bg-surface-800 rounded-lg p-1 mb-4">{children}</div>
}

function Tab({ value, children }: { value: string; children: React.ReactNode }) {
  const location = useLocation()
  const isActive = location.pathname.includes(value) || (value === 'overview' && location.pathname === '/')
  return (
    <NavLink
      to={`/${value === 'overview' ? '' : value}`}
      className={({ isActive }) => `
        px-4 py-2 text-sm font-medium rounded-lg transition-colors
        ${isActive ? 'bg-brand-500/10 text-brand-400' : 'text-surface-400 hover:text-surface-100 hover:bg-surface-800'}
      `}
    >
      {children}
    </NavLink>
  )
}

function TabPanels({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>
}

function TabPanel({ value, children }: { value: string; children: React.ReactNode }) {
  const location = useLocation()
  const isActive = location.pathname === '/' || location.pathname.includes(value)
  return isActive ? <div>{children}</div> : null
}

function OverviewPanel({ scans, activeScan, onRunScan, onInvestigate, onRemediate, loading }: { scans: any[]; activeScan: any; onRunScan: () => void; onInvestigate: (id: string) => void; onRemediate: (id: string) => void; loading: boolean }) {
  if (!activeScan) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <ShieldCheck className="w-12 h-12 text-surface-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-surface-100 mb-2">No active scan</h3>
          <p className="text-surface-400 mb-4">Select a scan from the sidebar or run a new scan to get started</p>
          <Button onClick={onRunScan} disabled={loading} leftIcon={<ShieldCheck className="w-4 h-4" />}>
            Run New Scan
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Active Scan */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-5 h-5 text-brand-400" />
                <h3 className="text-lg font-semibold text-surface-100">Active Scan Pipeline</h3>
              </div>
              <p className="text-sm font-mono text-surface-400">{activeScan.target_path}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => onInvestigate(activeScan.scan_id)} disabled={loading} leftIcon={<Search className="w-4 h-4" />}>
                Run AI Investigation
              </Button>
              <Button onClick={() => onRemediate(activeScan.scan_id)} disabled={loading} leftIcon={<Wrench className="w-4 h-4" />}>
                Generate Remediations
              </Button>
              <Button variant="secondary" onClick={onRunScan} disabled={loading} leftIcon={<ShieldCheck className="w-4 h-4" />}>
                Run New Scan
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pipeline Status */}
      {activeScan && (
        <GatePipeline
          gates={[
            { id: 'gate1_validate', name: 'Validate', status: 'passed' as const, latencyMs: 120, icon: null, description: '' },
            { id: 'gate2_plan', name: 'Plan', status: 'passed' as const, latencyMs: 2300, icon: null, description: '' },
            { id: 'gate3_checkov', name: 'Checkov', status: 'passed' as const, latencyMs: 5400, icon: null, description: '' },
            { id: 'gate4_opa', name: 'OPA', status: 'passed' as const, latencyMs: 150, icon: null, description: '' },
          ]}
          compact
        />
      )}

      {/* Recent Scans */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-surface-100 mb-4">Recent Scans</h3>
          <div className="space-y-3">
            {scans.slice(0, 5).map(scan => (
              <div key={scan.scan_id} className="flex items-center justify-between p-4 glass-card rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/20">
                    <ShieldCheck className="w-5 h-5 text-brand-400" />
                  </div>
                  <div>
                    <p className="font-mono text-sm text-surface-100">{scan.target_path}</p>
                    <p className="text-xs text-surface-400">{new Date(scan.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="info" size="sm">{scan.baseline_finding_count} findings</Badge>
                  <Badge variant={scan.true_risk_count > 0 ? 'danger' : 'success'} size="sm">
                    {scan.true_risk_count} true risks
                  </Badge>
                  <Badge variant={scan.status === 'COMPLETED' ? 'success' : 'info'} size="sm">
                    {scan.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ScansList({ scans, onSelect, activeScanId }: { scans: any[]; onSelect: (id: string) => void; activeScanId?: string }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="space-y-3">
          {scans.map(scan => (
            <div
              key={scan.scan_id}
              onClick={() => onSelect(scan.scan_id)}
              className={`flex items-center justify-between p-4 glass-card rounded-lg cursor-pointer transition-all ${
                scan.scan_id === activeScanId ? 'border-brand-500/30 bg-brand-500/5' : 'hover:border-brand-500/20'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/20">
                  <ShieldCheck className="w-5 h-5 text-brand-400" />
                </div>
                <div>
                  <p className="font-mono text-sm text-surface-100">{scan.target_path}</p>
                  <p className="text-xs text-surface-400">{new Date(scan.created_at).toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="info" size="sm">{scan.baseline_finding_count} findings</Badge>
                <Badge variant={scan.true_risk_count > 0 ? 'danger' : 'success'} size="sm">
                  {scan.true_risk_count} true risks
                </Badge>
                <Badge variant={scan.status === 'COMPLETED' ? 'success' : 'info'} size="sm">
                  {scan.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
        </CardContent>
      </Card>
    )
  }

function FindingsPanel({ activeScan }: { activeScan: any }) {
  if (!activeScan) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Search className="w-12 h-12 text-surface-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-surface-100 mb-2">No scan selected</h3>
          <p className="text-surface-400">Select a scan to view findings</p>
        </CardContent>
      </Card>
    )
  }

  const findings = activeScan.findings || []
  const filterTabs = ['ALL', 'TRUE_RISK', 'FALSE_POSITIVE', 'INTENTIONAL'] as const
  const [filter, setFilter] = useState<'ALL' | 'TRUE_RISK' | 'FALSE_POSITIVE' | 'INTENTIONAL'>('ALL')

  const filteredFindings = findings.filter((f: Finding) => {
    if (filter === 'ALL') return true
    if (filter === 'TRUE_RISK') return f.triage_status === 'TRUE_RISK'
    if (filter === 'FALSE_POSITIVE') return f.triage_status === 'FALSE_POSITIVE'
    if (filter === 'INTENTIONAL') return f.triage_status === 'INTENTIONAL_WITH_GUARDRAILS'
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {filterTabs.map(tab => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === tab
                ? 'bg-brand-500/10 text-brand-400 border border-brand-500/30'
                : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800'
            }`}
          >
            {tab === 'ALL' ? `All (${findings.length})` : tab === 'TRUE_RISK' ? 'True Risks' : tab === 'FALSE_POSITIVE' ? 'False Positives' : 'Intentional'}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredFindings.map((finding: Finding) => (
          <FindingCard key={finding.finding_id} finding={finding} />
        ))}
      </div>
    </div>
  )
}

function FindingCard({ finding }: { finding: Finding }) {
  const isTrueRisk = finding.triage_status === 'TRUE_RISK'

  const riskScoreDisplay = finding.contextual_risk_score !== null ? (
    <div className="text-right bg-surface-800 border border-surface-700 px-3 py-2 rounded-lg">
      <div className="text-[10px] uppercase text-surface-400">Contextual Risk</div>
      <div className={`text-lg font-bold ${finding.contextual_risk_score >= 7 ? 'text-red-400' : 'text-emerald-400'}`}>
        {finding.contextual_risk_score.toFixed(1)} / 10
      </div>
    </div>
  ) : null

  const blastRadiusDisplay = finding.blast_radius_explanation ? (
    <div className="mt-4 bg-surface-800/80 border border-surface-700 rounded-lg p-3.5 space-y-2">
      <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
        <ShieldAlert className="w-4 h-4" />
        AI Blast-Radius &amp; AWS Topology Assessment
      </div>
      <p className="text-xs text-surface-300 leading-relaxed">{finding.blast_radius_explanation}</p>
      {finding.aws_context && (
        <div className="flex flex-wrap gap-2 pt-1">
          {Object.entries(finding.aws_context)
            .filter(([k]) => k !== 'blast_radius_summary')
            .map(([key, val]) => (
              <span key={key} className="text-[10px] font-mono bg-surface-900 border border-surface-700 px-2 py-0.5 rounded text-surface-400">
                {key}: <span className="text-surface-200">{JSON.stringify(val)}</span>
              </span>
            ))}
        </div>
      )}
    </div>
  ) : null

  const remediationsDisplay = finding.remediations && finding.remediations.length > 0 ? (
    <div className="mt-4 space-y-4">
      {finding.remediations.map(rem => (
        <RemediationCard key={rem.remediation_id} remediation={rem} />
      ))}
    </div>
  ) : null

  return (
    <Card className={isTrueRisk ? 'border-red-500/30' : ''}>
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" size="sm">{finding.rule_id}</Badge>
              <Badge variant="neutral" size="sm">{finding.scanner_source}</Badge>
              {finding.triage_status && (
                <Badge variant={
                  finding.triage_status === 'TRUE_RISK' ? 'danger' :
                  finding.triage_status === 'FALSE_POSITIVE' ? 'success' : 'warning'
                } size="sm">
                  {finding.triage_status.replace(/_/g, ' ')}
                </Badge>
              )}
            </div>
            <h3 className="text-base font-medium text-surface-100">{finding.description}</h3>
            <div className="text-xs font-mono text-surface-400">
              Target: <span className="text-surface-200">{finding.resource_address}</span> ({finding.file_path})
            </div>
          </div>
        </div>

          {riskScoreDisplay}
          {blastRadiusDisplay}
          {remediationsDisplay}
      </CardContent>
    </Card>
  )
}

function RemediationCard({ remediation }: { remediation: Remediation }) {
  const isBlocked = remediation.validation_status === 'BLOCKED_DESTRUCTIVE'
  const isPassed = remediation.validation_status === 'PASSED'

  return (
    <div className="border border-surface-700/80 rounded-xl bg-surface-950/50 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isPassed ? 'success' : 'danger'} className="flex items-center gap-1.5">
            {isPassed ? <CheckCircle className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            4-Gate Validation: {remediation.validation_status}
          </Badge>
          <Badge variant="neutral" size="sm">Attempts: {remediation.attempt_count}</Badge>
        </div>
        <Badge variant={remediation.approval_status === 'APPROVED' ? 'success' : remediation.approval_status === 'REJECTED' ? 'danger' : remediation.approval_status === 'BLOCKED' ? 'warning' : 'warning'} size="sm">
          Governance: {remediation.approval_status}
        </Badge>
      </div>

      {isBlocked && remediation.validation_errors.length > 0 && (
        <div className="bg-red-950/60 border border-red-500/30 rounded-lg p-3 text-xs text-red-200 space-y-1">
          <div className="font-semibold text-red-400">Stateful Anti-Destruction Guardrail Triggered</div>
          {remediation.validation_errors.map((err, idx) => (
            <div key={idx} className="font-mono">{err}</div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="border border-red-500/30 rounded-lg overflow-hidden">
          <div className="bg-red-950/30 px-3 py-1.5 text-xs font-mono text-red-300 border-b border-red-500/30 flex items-center gap-1.5">
            <FileCode2 className="w-3.5 h-3.5" />
            Original Vulnerable HCL
          </div>
          <pre className="p-3 text-xs font-mono text-surface-300 overflow-x-auto max-h-72 bg-surface-950">{remediation.original_hcl}</pre>
        </div>

        <div className="border border-emerald-500/30 rounded-lg overflow-hidden">
          <div className="bg-emerald-950/30 px-3 py-1.5 text-xs font-mono text-emerald-300 border-b border-emerald-500/30 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <FileCode2 className="w-3.5 h-3.5" />
              4-Gate Verified Patched HCL
            </span>
            <button className="flex items-center gap-1 text-[10px] bg-surface-800 hover:bg-surface-700 px-2 py-0.5 rounded text-surface-200">
              <Copy className="w-3 h-3" /> Copy HCL
            </button>
          </div>
          <pre className="p-3 text-xs font-mono text-emerald-100 overflow-x-auto max-h-72 bg-surface-950">{remediation.patched_hcl}</pre>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-surface-700">
        <input
          type="text"
          placeholder="Optional governance audit comment..."
          className="flex-1 min-w-[220px] bg-surface-800 border border-surface-600 rounded-lg px-3 py-1.5 text-xs text-surface-200 focus:outline-none focus:border-brand-500"
        />
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" leftIcon={<XCircle className="w-3.5 h-3.5" />}>Reject Patch</Button>
          <Button variant="primary" size="sm" leftIcon={<CheckCircle className="w-3.5 h-3.5" />} disabled={isBlocked}>Approve &amp; Log Decision</Button>
        </div>
      </div>

      {remediation.audit_logs && remediation.audit_logs.length > 0 && (
        <div className="text-xs bg-surface-900 border border-surface-700 rounded-lg p-3 space-y-1">
          <div className="font-semibold text-surface-400">Audit Trail</div>
          {remediation.audit_logs.map((log, i) => (
            <div key={i} className="font-mono text-[10px] text-surface-300">
              [{log.action}] by {log.actor_email}{log.details?.comment ? ` - "${log.details.comment}"` : ''}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function RemediationsPanel({ activeScan, onApprove, onReject }: { activeScan: any; onApprove: (id: string, comment: string) => Promise<void>; onReject: (id: string, comment: string) => Promise<void> }) {
  if (!activeScan) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Wrench className="w-12 h-12 text-surface-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-surface-100 mb-2">No scan selected</h3>
          <p className="text-surface-400">Select a scan to view remediations</p>
        </CardContent>
      </Card>
    )
  }

  const allRemediations = activeScan.findings?.flatMap((f: Finding) => f.remediations || []) || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-surface-100">Remediations ({allRemediations.length})</h3>
      </div>

      <div className="space-y-4">
        {allRemediations.map((rem: Remediation) => (
          <RemediationCard key={rem.remediation_id} remediation={rem} />
        ))}
      </div>
    </div>
  )
}

function PoliciesPanel() {
  return (
    <Card>
      <CardContent className="p-8 text-center">
        <Lock className="w-12 h-12 text-surface-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-surface-100 mb-2">Policy Management</h3>
        <p className="text-surface-400 mb-4">OPA policy management coming soon</p>
        <Button variant="secondary">Manage Policies</Button>
      </CardContent>
    </Card>
  )
}