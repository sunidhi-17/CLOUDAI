import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ShieldCheck, Mail, User, Lock, Eye, EyeOff, AlertTriangle, CheckCircle } from 'lucide-react'
import { Button, Input, Card, CardContent, Badge } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const demoUsers = [
  { email: 'admin@cloudsentinel.local', role: 'admin', label: 'Admin - Full Access' },
  { email: 'approver@cloudsentinel.local', role: 'approver', label: 'Approver - Can Approve/Reject' },
  { email: 'operator@cloudsentinel.local', role: 'operator', label: 'Operator - Scan & Remediate' },
  { email: 'viewer@cloudsentinel.local', role: 'viewer', label: 'Viewer - Read Only' },
]

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const { showToast } = useToast()

  const [email, setEmail] = useState('')
  const [role, setRole] = useState('operator')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const from = location.state?.from?.pathname || '/'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    await new Promise(resolve => setTimeout(resolve, 500))

    try {
      login(email, role)
      showToast({
        type: 'success',
        title: 'Welcome back!',
        message: `Signed in as ${role}`,
      })
      navigate(from, { replace: true })
    } catch {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/30">
              <ShieldCheck className="w-8 h-8 text-brand-400" />
            </div>
            <h1 className="text-2xl font-bold text-surface-100">Cloud Sentinel AI</h1>
          </div>
          <p className="text-surface-400 text-sm">Sign in to access your security dashboard</p>
        </div>

        <div className="mb-6 p-4 glass-card rounded-xl">
          <p className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-3">Quick Access (Demo)</p>
          <div className="space-y-2">
            {demoUsers.map((user, idx) => (
              <button
                key={user.email}
                onClick={() => {
                  setEmail(user.email)
                  setRole(user.role)
                }}
                className={`w-full text-left p-3 rounded-lg transition-all ${
                  email === user.email && role === user.role
                    ? 'bg-brand-500/10 border border-brand-500/30 text-brand-400'
                    : 'text-surface-300 hover:bg-surface-800 hover:text-surface-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-medium text-brand-400">
                        {user.email.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-surface-100">{user.email}</p>
                      <p className="text-xs text-surface-400">{user.label}</p>
                    </div>
                  </div>
                  {email === user.email && role === user.role && (
                    <CheckCircle className="w-4 h-4 text-brand-400" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="toast-error p-3 rounded-lg" role="alert">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-surface-200 mb-1.5">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="user@cloudsentinel.local"
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="role" className="block text-sm font-medium text-surface-200 mb-1.5">
                  Role
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  className="input"
                  disabled={loading}
                >
                  <option value="admin">Admin - Full Access</option>
                  <option value="approver">Approver - Can Approve/Reject</option>
                  <option value="operator">Operator - Scan & Remediate</option>
                  <option value="viewer">Viewer - Read Only</option>
                </select>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-surface-200 mb-1.5">
                  Password (Demo)
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password (any for demo)"
                    leftIcon={<Lock className="w-4 h-4" />}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-100"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                    disabled={loading}
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" loading={loading} leftIcon={<ShieldCheck className="w-4 h-4" />}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-6 text-center text-xs text-surface-500">
          <p>Demo mode - any password works. Choose a role above to get started quickly.</p>
        </div>
      </div>
    </div>
  )
}