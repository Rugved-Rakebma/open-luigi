import { useEffect } from 'react'
import { DeskContainer } from '@/components/layout/DeskContainer'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { ErrorProvider } from '@/contexts/ErrorContext'
import { DeskProvider } from '@/contexts/DeskContext'
import { ThemeProvider } from '@/contexts/ThemeContext'
import { MCPServerProvider } from '@/contexts/MCPServerContext'
import { FilePreviewProvider, useFilePreview } from '@/contexts/FilePreviewContext'
import { FilePreviewPanel } from '@/components/file-preview/FilePreviewPanel'
import { ErrorToast } from '@/components/ui/ErrorToast'
import { invoke } from '@tauri-apps/api/core'

function AppContent() {
  const { state: authState, logout } = useAuth()
  const { isOpen, currentFile, closePreview } = useFilePreview()

  // Close splash screen once the app is ready
  useEffect(() => {
    if (authState.isInitialized && !authState.isLoading) {
      invoke('close_splashscreen').catch(() => {
        // Silently handle if splash screen is already closed
      })
    }
  }, [authState.isInitialized, authState.isLoading])

  // Show loading while initializing
  if (authState.isLoading || !authState.isInitialized) {
    return <LoadingScreen variant="fullscreen" />
  }

  // In open source mode, we should always be authenticated after init
  // but handle edge case just in case
  if (!authState.isAuthenticated) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">Initialization Error</h1>
          <p className="text-muted-foreground">Failed to initialize local user. Please restart the application.</p>
        </div>
        <ErrorToast position="top" />
      </div>
    )
  }

  // Main application - directly show DeskContainer (no login/onboarding gates)
  return (
    <div className="h-screen bg-background">
      <DeskContainer onLogout={logout} />
      <ErrorToast position="top" />
      <FilePreviewPanel
        isOpen={isOpen}
        file={currentFile}
        onClose={closePreview}
      />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ErrorProvider>
        <AuthProvider>
          <MCPServerProvider>
            <DeskProvider>
              <FilePreviewProvider>
                <AppContent />
              </FilePreviewProvider>
            </DeskProvider>
          </MCPServerProvider>
        </AuthProvider>
      </ErrorProvider>
    </ThemeProvider>
  )
}
