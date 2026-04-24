import { ExternalLink } from 'lucide-react'

interface SettingsSection {
  label: string
  id: string
}

interface SettingsNavigationProps {
  collapsed: boolean
}

export function SettingsNavigation({ collapsed }: SettingsNavigationProps) {
  // Settings navigation sections
  const settingsSections: SettingsSection[] = [
    { label: 'Application Updates', id: 'updates' },
    { label: 'Appearance', id: 'appearance' },
    { label: 'API Keys', id: 'api-keys' },
    { label: 'Credentials Vault', id: 'credentials-vault' },
    { label: 'OAuth Settings', id: 'oauth-settings' }
  ]

  const handleSettingsScroll = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'center' 
    })
  }

  // Hide completely when collapsed
  if (collapsed) {
    return null
  }

  return (
    <div className="flex flex-col h-full">
      {/* Settings Sections */}
      <div className="px-6 py-4 space-y-2">
        {settingsSections.map((section) => (
          <button
            key={section.id}
            onClick={() => handleSettingsScroll(section.id)}
            className="block w-full text-left py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            aria-label={`Navigate to ${section.label} settings`}
          >
            {section.label}
          </button>
        ))}
      </div>
      
      {/* Support Section */}
      <div className="mt-auto px-6 py-4 border-t border-border">
        <div className="space-y-2">
          <h3 className="text-xs font-normal text-muted-foreground/60 uppercase tracking-wider">
            Support
          </h3>
          <div className="flex items-center gap-2">
            <ExternalLink className="h-3 w-3 text-muted-foreground" />
            <a
              href="https://github.com/Rugved-Rakebma/open-luigi/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors flex-1"
              aria-label="Report issues on GitHub"
            >
              Report an issue on GitHub
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}