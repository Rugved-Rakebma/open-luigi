import { check, Update } from '@tauri-apps/plugin-updater';
import { ask } from '@tauri-apps/plugin-dialog';
import { relaunch } from '@tauri-apps/plugin-process';

interface UpdateProgress {
  event: 'Started' | 'Progress' | 'Finished';
  data?: {
    contentLength?: number;
    chunkLength?: number;
  };
}

/**
 * Check for application updates and optionally install them
 * @param onUserClick - If true, shows "no update" message when already on latest version
 * @param onProgress - Optional callback for download progress tracking
 * @returns Promise<boolean> - True if update was installed, false otherwise
 */
export async function checkForAppUpdates(
  onUserClick = false,
  onProgress?: (downloaded: number, total: number) => void
): Promise<boolean> {
  try {
    console.log('🔍 Checking for updates...');
    const update: Update | null = await check();

    if (!update?.available) {
      console.log('✓ Already on latest version');
      if (onUserClick) {
        // Only show "no update" message if user manually checked
        await ask('You are on the latest version! 🎉', {
          title: 'No Update Available',
          kind: 'info',
          okLabel: 'OK',
        });
      }
      return false;
    }

    // Update available
    console.log(`🆕 Update to ${update.version} available`);
    console.log(`📝 Release notes: ${update.body}`);

    const yes = await ask(
      `A new version (${update.version}) is available!\n\n${update.body || 'See release notes on GitHub.'}`,
      {
        title: 'Update Available',
        kind: 'info',
        okLabel: 'Update Now',
        cancelLabel: 'Later',
      }
    );

    if (!yes) {
      console.log('⏭️ User skipped update');
      return false;
    }

    // Download and install
    console.log('⬇️ Downloading update...');
    let totalBytes = 0;
    let downloadedBytes = 0;

    await update.downloadAndInstall((progress: UpdateProgress) => {
      switch (progress.event) {
        case 'Started':
          totalBytes = progress.data?.contentLength || 0;
          console.log(`📦 Downloading ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
          break;
        case 'Progress':
          downloadedBytes += progress.data?.chunkLength || 0;
          const percent = totalBytes > 0 ? (downloadedBytes / totalBytes) * 100 : 0;
          console.log(`⬇️ Progress: ${percent.toFixed(1)}%`);
          onProgress?.(downloadedBytes, totalBytes);
          break;
        case 'Finished':
          console.log('✅ Download complete');
          break;
      }
    });

    console.log('🔄 Installing update and relaunching...');
    await relaunch();
    return true;

  } catch (error) {
    console.error('❌ Update check failed:', error);
    if (onUserClick) {
      await ask(
        `Failed to check for updates. Please check your internet connection.`,
        {
          title: 'Update Check Failed',
          kind: 'error',
          okLabel: 'OK',
        }
      );
    }
    return false;
  }
}
