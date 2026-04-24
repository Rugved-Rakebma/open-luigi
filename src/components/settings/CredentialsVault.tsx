import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Trash2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { invoke } from '@tauri-apps/api/core';

interface CredentialInfo {
  id: string;
  provider: string;
  displayName: string;
  metadata?: any;
  createdAt: string;
  lastUsed?: string;
  useCount: number;
}

export const CredentialsVault: React.FC = () => {
  const [credentials, setCredentials] = useState<CredentialInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(new Set());
  const [credentialValues, setCredentialValues] = useState<Record<string, string>>({});

  const loadCredentials = async () => {
    try {
      setLoading(true);
      setError(null);
      const creds = await invoke<CredentialInfo[]>('vault_list_credentials');
      setCredentials(creds);
    } catch (err) {
      setError(`Failed to load credentials: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCredentials();
  }, []);

  const toggleVisibility = async (credId: string) => {
    if (visibleIds.has(credId)) {
      // Hide it
      setVisibleIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(credId);
        return newSet;
      });
      setCredentialValues(prev => {
        const newValues = { ...prev };
        delete newValues[credId];
        return newValues;
      });
    } else {
      // Show it - fetch the actual value
      try {
        const value = await invoke<string>('vault_get_credential', { vaultId: credId });
        setCredentialValues(prev => ({ ...prev, [credId]: value }));
        setVisibleIds(prev => new Set(prev).add(credId));
      } catch (err) {
        setError(`Failed to retrieve credential: ${err}`);
      }
    }
  };

  const deleteCredential = async (credId: string, displayName: string) => {
    if (!confirm(`Are you sure you want to delete "${displayName}"? This cannot be undone.`)) {
      return;
    }

    try {
      await invoke('vault_delete_credential', { vaultId: credId });
      await loadCredentials();
    } catch (err) {
      setError(`Failed to delete credential: ${err}`);
    }
  };

  const cleanupOrphaned = async () => {
    try {
      const count = await invoke<number>('vault_cleanup_orphaned');
      if (count > 0) {
        alert(`Cleaned up ${count} orphaned credential(s)`);
        await loadCredentials();
      } else {
        alert('No orphaned credentials found');
      }
    } catch (err) {
      setError(`Failed to cleanup: ${err}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Credentials Vault</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={cleanupOrphaned}
        >
          Clean Up Orphaned
        </Button>
      </div>

      {error && (
        <div className="text-xs text-destructive">{error}</div>
      )}

      {credentials.length === 0 ? (
        <p className="text-sm text-muted-foreground">No credentials stored. OAuth tokens will appear here when you authenticate MCP servers.</p>
      ) : (
        <div className="space-y-2">
          {credentials.map(cred => (
            <div key={cred.id} className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-foreground">{cred.displayName}</span>
                <div className="flex-1 border-b border-dotted border-border"></div>
                <span className="text-xs text-muted-foreground">Used {cred.useCount} time{cred.useCount !== 1 ? 's' : ''}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleVisibility(cred.id)}
                  className="h-7 w-7 p-0"
                >
                  {visibleIds.has(cred.id) ? (
                    <EyeOff className="h-3 w-3" />
                  ) : (
                    <Eye className="h-3 w-3" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteCredential(cred.id, cred.displayName)}
                  className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>

              {visibleIds.has(cred.id) && credentialValues[cred.id] && (
                <div className="ml-4 p-2 bg-muted/30 rounded text-xs font-mono break-all">
                  {credentialValues[cred.id]}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};