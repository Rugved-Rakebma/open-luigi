import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { getConversationsForDesk } from '@/lib/api'
import { useMCPServerData } from '@/hooks/useMCPServers'
import type { Conversation } from '@/lib/desk-types'

interface ConfirmDeskDeletionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deskId: string
  deskName: string
  onConfirm: () => Promise<void>
}

export function ConfirmDeskDeletionDialog({
  open,
  onOpenChange,
  deskId,
  deskName,
  onConfirm,
}: ConfirmDeskDeletionDialogProps) {
  const [confirmText, setConfirmText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [isLoadingData, setIsLoadingData] = useState(false)
  const { servers } = useMCPServerData(deskId)

  const isValid = confirmText === 'DELETE'

  // Load conversation count when dialog opens
  useEffect(() => {
    if (open) {
      setConfirmText('')
      setIsLoadingData(true)

      getConversationsForDesk(deskId)
        .then(setConversations)
        .catch(console.error)
        .finally(() => setIsLoadingData(false))
    }
  }, [open, deskId])

  const handleConfirm = async () => {
    if (!isValid) return

    setIsDeleting(true)
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (error) {
      console.error('Failed to delete desk:', error)
    } finally {
      setIsDeleting(false)
    }
  }

  const conversationCount = conversations.length
  const serverCount = servers.length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
            Delete Workspace
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete the workspace and all associated data.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Workspace name */}
          <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/20 p-4">
            <p className="text-sm font-medium text-red-900 dark:text-red-100">
              Workspace: <span className="font-semibold">{deskName}</span>
            </p>
          </div>

          {/* What will be deleted */}
          <div className="space-y-2">
            <p className="text-sm font-medium">The following data will be permanently deleted:</p>
            {isLoadingData ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading data...
              </div>
            ) : (
              <ul className="text-sm text-muted-foreground space-y-1 ml-4 list-disc">
                <li>
                  <strong>{conversationCount}</strong> conversation{conversationCount !== 1 ? 's' : ''}
                  {conversationCount > 0 && ' and all their messages'}
                </li>
                <li>All prompt templates for this workspace</li>
                <li>
                  <strong>{serverCount}</strong> MCP server configuration{serverCount !== 1 ? 's' : ''}
                </li>
                <li>All tool execution history</li>
              </ul>
            )}
          </div>

          {/* Confirmation input */}
          <div className="space-y-2">
            <Label htmlFor="confirm-text" className="text-sm font-medium">
              Type <span className="font-mono font-semibold">DELETE</span> to confirm
            </Label>
            <Input
              id="confirm-text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="font-mono"
              autoComplete="off"
              disabled={isDeleting}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={!isValid || isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              'Delete Workspace'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
