import { useState } from 'react'
import { useAuth, useTheme } from '@context'
import { ShieldCheck, Moon, Sun, User, Key, Bell, Shield, Palette, Save, CheckCircle } from 'lucide-react'
import { Button, Card, CardContent, Input, Badge } from '@components/ui'
import { useToast } from '@context/ToastContext'

export function SettingsPage() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'appearance' | 'notifications'>('profile')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Key },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ] as const

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    await new Promise(resolve => setTimeout(resolve, 1000))
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="flex-1 p-6 space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-100">Settings</h1>
          <p className="text-surface-400 text-sm mt-1">Manage your account and preferences</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleSave} disabled={saving} leftIcon={saving ? null : <Save className="w-4 h-4" />}>
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {saved && (
        <div className="toast-success p-3 rounded-lg" role="alert">
          <CheckCircle className="w-5 h-5" />
          <span>Settings saved successfully</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="lg:w-56 flex-shrink-0">
          <nav className="space-y-1" role="navigation" aria-label="Settings navigation">
            {tabs.map(tab => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                    ${isActive
                      ? 'bg-brand-500/10 text-brand-400 border-l-2 border-brand-500'
                      : 'text-surface-400 hover:text-surface-100 hover:bg-surface-800'}
                  `}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {activeTab === 'profile' && <ProfileTab user={user} />}
          {activeTab === 'security' && <SecurityTab />}
          {activeTab === 'appearance' && <AppearanceTab theme={theme} onToggleTheme={toggleTheme} />}
          {activeTab === 'notifications' && <NotificationsTab />}
        </div>
      </div>
    </div>
  )
}

function ProfileTab({ user }: { user: { email: string; role: string } | null }) {
  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <h2 className="text-lg font-semibold text-surface-100">Profile Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-400 mb-1">Email</label>
            <Input value={user?.email || ''} disabled />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-400 mb-1">Role</label>
            <Input value={user?.role || ''} disabled />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="info" size="sm">Demo Account</Badge>
          <Badge variant="neutral" size="sm">Last login: Just now</Badge>
        </div>
      </CardContent>
    </Card>
  )
}

function SecurityTab() {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-surface-100">API Keys</h2>
          <p className="text-surface-400">Manage your API keys for programmatic access</p>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 glass-card rounded-lg">
              <div>
                <p className="font-medium text-surface-100">Default API Key</p>
                <p className="text-sm text-surface-400">Created 2 days ago • Last used 1 hour ago</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" leftIcon={<CheckCircle className="w-3.5 h-3.5" />}>View</Button>
                <Button variant="danger" size="sm">Revoke</Button>
              </div>
            </div>
            <Button variant="secondary" size="sm" leftIcon={<CheckCircle className="w-3.5 h-3.5" />}>Generate New Key</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-surface-100">Two-Factor Authentication</h2>
          <p className="text-surface-400">Add an extra layer of security to your account</p>
          <Button variant="secondary" leftIcon={<CheckCircle className="w-4 h-4" />}>Enable 2FA</Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-surface-100">Active Sessions</h2>
          <p className="text-surface-400">Manage your active login sessions</p>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-3 glass-card rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-500/20 flex items-center justify-center">
                  <span className="text-sm font-medium text-brand-400">C</span>
                </div>
                <div>
                  <p className="font-medium text-surface-100">Current Session</p>
                  <p className="text-sm text-surface-400">Chrome on macOS • Active now</p>
                </div>
              </div>
              <Badge variant="success" size="sm">Current</Badge>
            </div>
            <Button variant="secondary" size="sm" className="w-full">Revoke All Other Sessions</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function AppearanceTab({ theme, onToggleTheme }: { theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-surface-100">Theme</h2>
          <p className="text-surface-400">Choose your preferred color scheme</p>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => theme !== 'light' && onToggleTheme()}
              className={`p-4 rounded-xl border-2 transition-all ${theme === 'light' ? 'border-brand-500 bg-brand-500/10' : 'border-surface-700 hover:border-brand-500/30'}`}
            >
              <Sun className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="font-medium text-surface-100">Light</p>
              <p className="text-sm text-surface-400">Clean and bright</p>
            </button>
            <button
              onClick={() => theme !== 'dark' && onToggleTheme()}
              className={`p-4 rounded-xl border-2 transition-all ${theme === 'dark' ? 'border-brand-500 bg-brand-500/10' : 'border-surface-700 hover:border-brand-500/30'}`}
            >
              <Moon className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <p className="font-medium text-surface-100">Dark</p>
              <p className="text-sm text-surface-400">Easy on the eyes</p>
            </button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-surface-100">Density</h2>
          <p className="text-surface-400">Adjust the spacing and compactness of the interface</p>
          <div className="grid grid-cols-3 gap-4">
            {['comfortable', 'standard', 'compact'].map(density => (
              <button
                key={density}
                className={`p-4 rounded-xl border-2 transition-all border-surface-700 hover:border-brand-500/30 ${density === 'standard' ? 'border-brand-500 bg-brand-500/10' : ''}`}
              >
                <p className="font-medium text-surface-100 capitalize">{density}</p>
                <p className="text-sm text-surface-400 mt-1">
                  {density === 'comfortable' ? 'More spacing' : density === 'standard' ? 'Balanced' : 'Compact'}
                </p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function NotificationsTab() {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-surface-100">Notification Preferences</h2>
          <p className="text-surface-400">Choose how you want to be notified</p>
          <div className="space-y-4">
            {[
              { label: 'Scan Completed', desc: 'When a scan finishes', enabled: true },
              { label: 'Investigation Complete', desc: 'When AI investigation finishes', enabled: true },
              { label: 'Remediation Ready', desc: 'When patches are ready for review', enabled: true },
              { label: 'Approval Required', desc: 'When your approval is needed', enabled: true },
              { label: 'Security Alerts', desc: 'Critical security findings', enabled: true },
              { label: 'Weekly Digest', desc: 'Weekly security summary', enabled: false },
            ].map((item, idx) => (
              <label key={idx} className="flex items-center justify-between p-4 glass-card rounded-lg">
                <div>
                  <p className="font-medium text-surface-100">{item.label}</p>
                  <p className="text-sm text-surface-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked={item.enabled}
                  className="w-5 h-5 rounded border-surface-600 text-brand-500 focus:ring-brand-500"
                />
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-surface-100">Delivery Methods</h2>
          <p className="text-surface-400">Choose how you receive notifications</p>
          <div className="space-y-3">
            <label className="flex items-center gap-3 p-3 glass-card rounded-lg cursor-pointer hover:border-brand-500/30 transition-colors">
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-surface-600 text-brand-500 focus:ring-brand-500" />
              <div>
                <p className="font-medium text-surface-100">In-App Notifications</p>
                <p className="text-sm text-surface-400">Real-time notifications in the dashboard</p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-3 glass-card rounded-lg cursor-pointer hover:border-brand-500/30 transition-colors">
              <input type="checkbox" className="w-5 h-5 rounded border-surface-600 text-brand-500 focus:ring-brand-500" />
              <div>
                <p className="font-medium text-surface-100">Email Notifications</p>
                <p className="text-sm text-surface-400">Receive notifications via email</p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-3 glass-card rounded-lg cursor-pointer hover:border-brand-500/30 transition-colors">
              <input type="checkbox" className="w-5 h-5 rounded border-surface-600 text-brand-500 focus:ring-brand-500" />
              <div>
                <p className="font-medium text-surface-100">Slack Integration</p>
                <p className="text-sm text-surface-400">Send notifications to Slack channels</p>
              </div>
            </label>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}