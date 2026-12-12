import { Link } from 'react-router-dom'
import { ShieldCheck, ShieldAlert, Search, Wrench, Lock, CheckCircle, ArrowRight, Zap, Brain, Server, GitBranch } from 'lucide-react'
import { Button, Badge } from '@components/ui'

const features = [
  {
    icon: ShieldAlert,
    title: 'Deterministic Scanning',
    description: 'Checkov + OPA Conftest catch misconfigurations before they reach production with zero false positives from deterministic rules.',
  },
  {
    icon: Brain,
    title: 'AI Investigation',
    description: 'LangGraph + Gemini 2.5 Flash analyzes findings with AWS topology context, blast-radius assessment, and prompt-injection isolation.',
  },
  {
    icon: Wrench,
    title: 'Automated Remediation',
    description: 'AI generates minimal Terraform patches, validated through 4 gates: Validate → Plan → Checkov → OPA with anti-destruction guardrails.',
  },
  {
    icon: Lock,
    title: 'Human Governance',
    description: 'Role-based approval workflow with immutable audit logs. No automatic deployment - every change requires explicit human consent.',
  },
]

const workflowSteps = [
  { number: '01', icon: Search, title: 'Scan', description: 'Deterministic Checkov + OPA scanning of Terraform HCL' },
  { number: '02', icon: Brain, title: 'Investigate', description: 'AI blast-radius analysis with AWS topology context' },
  { number: '03', icon: Wrench, title: 'Remediate', description: 'AI-generated patches with 4-gate validation' },
  { number: '04', icon: Lock, title: 'Approve', description: 'Human-in-the-loop governance with audit trail' },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[var(--color-bg-secondary)]/95 backdrop-blur-sm border-b border-[var(--color-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/30">
                <ShieldCheck className="w-5 h-5 text-brand-400" />
              </div>
              <span className="text-lg font-semibold text-surface-100">Cloud Sentinel AI</span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <Link to="#features" className="text-sm text-surface-400 hover:text-surface-100 transition-colors">Features</Link>
              <Link to="#workflow" className="text-sm text-surface-400 hover:text-surface-100 transition-colors">How It Works</Link>
              <Link to="#tech" className="text-sm text-surface-400 hover:text-surface-100 transition-colors">Technology</Link>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/login" className="btn-ghost btn-sm hidden sm:inline-flex">Sign In</Link>
              <Link to="/login" className="btn-primary btn-sm">Get Started</Link>
            </div>
          </div>
        </div>
        </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto mb-16">
            <Badge variant="success" className="mb-6 inline-flex gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Now in Public Beta
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-surface-100 mb-6 leading-tight">
              Autonomous IaC Security for <span className="gradient-text">AWS at Scale</span>
            </h1>
            <p className="text-lg sm:text-xl text-surface-300 max-w-2xl mx-auto mb-10">
              Cloud Sentinel AI detects, investigates, and safely remediates Terraform security misconfigurations 
              before infrastructure changes reach production on AWS.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/login">
                <Button size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Start Free Trial
                </Button>
              </Link>
              <Link to="#features">
                <Button variant="secondary" size="lg">
                  View Features
                </Button>
              </Link>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative mt-16">
            <div className="glass-card rounded-2xl p-8 max-w-5xl mx-auto border-2 border-brand-500/20">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <StatCard icon={Search} value="15+" label="Security Rules" />
                <StatCard icon={Brain} value="95%" label="Noise Reduction" />
                <StatCard icon={Wrench} value="4" label="Validation Gates" />
                <StatCard icon={Lock} value="100%" label="Human Governance" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-[var(--color-bg-secondary)]/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="info" className="mb-4">Features</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-surface-100 mb-4">
              Comprehensive Security <span className="gradient-text">Pipeline</span>
            </h2>
            <p className="text-lg text-surface-300">
              Every layer of protection built for modern cloud infrastructure teams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, idx) => (
              <FeatureCard key={idx} {...feature} delay={idx * 100} />
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="info" className="mb-4">How It Works</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-surface-100 mb-4">
              Four-Stage <span className="gradient-text">Security Pipeline</span>
            </h2>
            <p className="text-lg text-surface-300">
              From code to compliance in one automated workflow with human oversight at every step.
            </p>
          </div>

          <div className="relative">
            {/* Connecting line */}
            <div className="hidden lg:absolute left-1/2 top-0 bottom-0 w-0.5 bg-[var(--color-border)]" />
            
            <div className="relative lg:grid lg:grid-cols-4 gap-8">
              {workflowSteps.map((step, idx) => (
                <WorkflowStep key={idx} {...step} index={idx} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Technology Stack */}
      <section id="tech" className="py-20 px-4 sm:px-6 lg:px-8 bg-[var(--color-bg-secondary)]/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Badge variant="info" className="mb-4">Technology</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-surface-100 mb-4">
              Built on <span className="gradient-text">Modern Stack</span>
            </h2>
            <p className="text-lg text-surface-300">
              Best-in-class tools orchestrated for security, reliability, and developer experience.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <TechCard icon={Server} title="FastAPI" desc="High-performance async Python API" />
            <TechCard icon={Zap} title="React 19" desc="Modern UI with concurrent features" />
            <TechCard icon={Brain} title="LangGraph" desc="Stateful AI agent orchestration" />
            <TechCard icon={GitBranch} title="Terraform" desc="Infrastructure as Code" />
            <TechCard icon={ShieldCheck} title="Checkov" desc="Static security analysis" />
            <TechCard icon={Lock} title="OPA" desc="Policy-as-code enforcement" />
            <TechCard icon={Zap} title="Gemini 2.5" desc="Multimodal AI reasoning" />
            <TechCard icon={ShieldAlert} title="Tailwind v4" desc="Utility-first styling" />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <div className="glass-card rounded-2xl p-8 sm:p-12 max-w-2xl mx-auto border-2 border-brand-500/20">
            <div className="mb-6">
              <ShieldCheck className="w-12 h-12 text-brand-400 mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-surface-100 mb-3">
                Ready to Secure Your Infrastructure?
              </h2>
              <p className="text-surface-300">
                Join teams automating IaC security with AI-powered remediation and human governance.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/login">
                <Button size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Start Free Trial
                </Button>
              </Link>
              <Link to="#features">
                <Button variant="secondary" size="lg">
                  Explore Features
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[var(--color-bg-secondary)] border-t border-[var(--color-border)] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/30">
                  <ShieldCheck className="w-5 h-5 text-brand-400" />
                </div>
                <span className="text-lg font-semibold text-surface-100">Cloud Sentinel AI</span>
              </div>
              <p className="text-surface-400 text-sm">
                Autonomous IaC security triage and 4-gate remediation platform for AWS.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-surface-100 mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-surface-400">
                <li><Link to="#features" className="hover:text-brand-400 transition-colors">Features</Link></li>
                <li><Link to="#workflow" className="hover:text-brand-400 transition-colors">How It Works</Link></li>
                <li><Link to="#tech" className="hover:text-brand-400 transition-colors">Technology</Link></li>
                <li><Link to="/login" className="hover:text-brand-400 transition-colors">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-surface-100 mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-surface-400">
                <li><Link to="#" className="hover:text-brand-400 transition-colors">Documentation</Link></li>
                <li><Link to="#" className="hover:text-brand-400 transition-colors">API Reference</Link></li>
                <li><Link to="#" className="hover:text-brand-400 transition-colors">Security</Link></li>
                <li><Link to="#" className="hover:text-brand-400 transition-colors">Blog</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-surface-100 mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-surface-400">
                <li><Link to="#" className="hover:text-brand-400 transition-colors">About</Link></li>
                <li><Link to="#" className="hover:text-brand-400 transition-colors">Careers</Link></li>
                <li><Link to="#" className="hover:text-brand-400 transition-colors">Contact</Link></li>
                <li><Link to="#" className="hover:text-brand-400 transition-colors">Privacy</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-[var(--color-border)] pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-surface-500">
              © 2026 Cloud Sentinel AI. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <a href="#" className="text-surface-400 hover:text-brand-400 transition-colors" aria-label="Twitter">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-12.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/></svg>
              </a>
              <a href="#" className="text-surface-400 hover:text-brand-400 transition-colors" aria-label="GitHub">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.804 2.807 1.28 3.491.977.077-.765.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.305-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.362 3.301-1.23 3.301-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 11.797 24 7.297 24 12c0 6.627-5.373 12-12 12z"/></svg>
              </a>
              <a href="#" className="text-surface-400 hover:text-brand-400 transition-colors" aria-label="LinkedIn">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.063-2.064 2.063zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

function StatCard({ icon: Icon, value, label }: { icon: React.ComponentType<{ className?: string }>; value: string; label: string }) {
  return (
    <div className="text-center p-4">
      <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 inline-block mb-4">
        <Icon className="w-6 h-6 text-brand-400" />
      </div>
      <p className="text-3xl font-bold text-surface-100">{value}</p>
      <p className="text-sm text-surface-400 mt-1">{label}</p>
    </div>
  )
}

function FeatureCard({ icon: Icon, title, description, delay = 0 }: { icon: React.ComponentType<{ className?: string }>; title: string; description: string; delay?: number }) {
  return (
    <div className="glass-card rounded-xl p-6 hover:border-brand-500/30 transition-all duration-300 animate-slide-up" style={{ animationDelay: `${delay}ms` }}>
      <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 inline-block mb-4">
        <Icon className="w-6 h-6 text-brand-400" />
      </div>
      <h3 className="text-lg font-semibold text-surface-100 mb-2">{title}</h3>
      <p className="text-surface-300 text-sm leading-relaxed">{description}</p>
    </div>
  )
}

function WorkflowStep({ number, icon: Icon, title, description, index }: { number: string; icon: React.ComponentType<{ className?: string }>; title: string; description: string; index: number }) {
  return (
    <div className="relative">
      <div className="flex flex-col items-center">
        <div className="relative z-10 w-16 h-16 rounded-full flex items-center justify-center bg-surface-800 border-2 border-[var(--color-border)]">
          <span className="text-2xl font-bold text-surface-100">{number}</span>
        </div>
        <div className="mt-4 text-center">
          <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 inline-block mb-3">
            <Icon className="w-6 h-6 text-brand-400" />
          </div>
          <h3 className="text-lg font-semibold text-surface-100 mb-1">{title}</h3>
          <p className="text-surface-300 text-sm">{description}</p>
        </div>
      </div>
    </div>
  )
}

function TechCard({ icon: Icon, title, desc }: { icon: React.ComponentType<{ className?: string }>; title: string; desc: string }) {
  return (
    <div className="glass-card rounded-xl p-6 hover:border-brand-500/30 transition-all duration-300">
      <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 inline-block mb-4">
        <Icon className="w-6 h-6 text-brand-400" />
      </div>
      <h3 className="text-lg font-semibold text-surface-100 mb-2">{title}</h3>
      <p className="text-surface-300 text-sm">{desc}</p>
    </div>
  )
}