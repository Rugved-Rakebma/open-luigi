import { useState, useEffect } from 'react'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ApiKeySettings } from '@/components/settings/ApiKeySettings'
import { CredentialsVault } from '@/components/settings/CredentialsVault'
import { useTheme } from '@/contexts/ThemeContext'
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import { getVersion } from '@tauri-apps/api/app'
import { checkForAppUpdates } from '@/lib/updater'
import { ScreenHeader } from './ScreenHeader'

interface SettingsProps {
  onClose: () => void
}

export function Settings({ onClose }: SettingsProps) {
  const { theme, setTheme } = useTheme()
  const [isSecurityNoticeExpanded, setIsSecurityNoticeExpanded] = useState(false)
  const [appVersion, setAppVersion] = useState<string>('')
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false)

  useEffect(() => {
    const loadAppInfo = async () => {
      try {
        const version = await getVersion()
        setAppVersion(version)
      } catch (error) {
        console.error('Failed to load app info:', error)
      }
    }

    loadAppInfo()
  }, [])

  return (
    <div className="flex flex-col h-full">
      <ScreenHeader
        title="Settings"
        subtitle="Manage your API keys, appearance, and application preferences"
        onClose={onClose}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto relative">
          <div className="px-8 py-8 max-w-4xl mx-auto space-y-8">
            {/* Application Updates */}
            <div id="updates" className="scroll-mt-6 space-y-3">
              <h2 className="text-base font-semibold">Application Updates</h2>
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">
                    Current version: {appVersion || 'Loading...'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Check for the latest version of Open Luigi.
                  </p>
                </div>
                <Button
                  onClick={async () => {
                    setIsCheckingUpdate(true)
                    await checkForAppUpdates(true)
                    setIsCheckingUpdate(false)
                  }}
                  disabled={isCheckingUpdate}
                  size="sm"
                  className="shrink-0"
                >
                  {isCheckingUpdate ? 'Checking...' : 'Check for Updates'}
                </Button>
              </div>
            </div>

            {/* Appearance */}
            <div id="appearance" className="scroll-mt-6 space-y-3">
              <h2 className="text-base font-semibold">Appearance</h2>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Theme</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Choose how Open Luigi looks to you. System setting will follow your operating system preference.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setTheme('light')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      theme === 'light'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    Light
                  </button>
                  <button
                    onClick={() => setTheme('dark')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      theme === 'dark'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    Dark
                  </button>
                  <button
                    onClick={() => setTheme('system')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      theme === 'system'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    System
                  </button>
                </div>
              </div>
            </div>

            {/* API Keys */}
            <div id="api-keys" className="scroll-mt-6">
              <ApiKeySettings />
            </div>

          {/* MCP Server Configuration moved to sidebar server icon */}

            <div id="credentials-vault" className="scroll-mt-6">
              <CredentialsVault />
            </div>

            <div id="oauth-settings" className="scroll-mt-6 space-y-3">
              <div>
                <h2 className="text-base font-semibold">OAuth Settings</h2>
                <p className="text-sm text-muted-foreground">
                  Clear stored OAuth tokens for MCP servers. Servers will need to re-authenticate.
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-foreground">Clear MCP OAuth Tokens</span>
                <div className="flex-1 border-b border-dotted border-border"></div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    try {
                      const { invoke } = await import('@tauri-apps/api/core')
                      const result = await invoke<string>('clear_mcp_oauth_tokens')
                      alert(result)
                    } catch (error) {
                      alert(`Failed to clear tokens: ${error}`)
                    }
                  }}
                  className="h-7 px-3"
                >
                  Clear All Tokens
                </Button>
              </div>
            </div>


            {/* Security Notice */}
            <div className="bg-warning/5 border border-warning/20 rounded-lg">
              <button
                onClick={() => setIsSecurityNoticeExpanded(!isSecurityNoticeExpanded)}
                className="w-full p-3 flex items-center gap-2 text-left hover:bg-warning/10 transition-colors rounded-lg"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-warning flex-shrink-0" />
                <span className="font-medium text-xs text-warning flex-1">Tool Security Notice</span>
                {isSecurityNoticeExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5 text-warning" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-warning" />
                )}
              </button>

              {isSecurityNoticeExpanded && (
                <div className="px-3 pb-3">
                  <div className="pl-5 space-y-2 text-xs">
                    <p className="text-muted-foreground leading-relaxed">
                      Open Luigi automatically executes tools during conversations. Only connect tools you trust, especially those with write access to files, databases, or external services.
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      We're actively developing granular tool permissions and execution controls. Until then, carefully consider each tool's capabilities before connecting.
                    </p>
                    <div className="mt-2 space-y-1 text-xs text-muted-foreground/80">
                      <p className="font-medium">Key considerations:</p>
                      <ul className="list-disc list-inside space-y-0.5 ml-2">
                        <li>Review tool descriptions before connecting</li>
                        <li>Avoid tools with destructive capabilities</li>
                        <li>Monitor tool execution in logs</li>
                        <li>Disconnect tools when not needed</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Version Info - Bottom Right */}
          {appVersion && (
            <div className="fixed bottom-4 right-4 text-right">
              <p className="text-[10px] text-muted-foreground/40 font-mono">
                v{appVersion}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}