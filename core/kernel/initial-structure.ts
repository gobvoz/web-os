import type { Kernel } from './kernel';

export async function ensureInitialStructure(kernel: Kernel) {
  // Try to obtain VFS; if not available, nothing to do
  let vfs: any;
  try {
    vfs = await kernel.getService<any>('vfs');
  } catch (err) {
    // VFS not available — caller should ensure VFS is initialized
    return;
  }

  // Track whether we loaded any public seeds
  let loadedAny = false;

  // Create directories based solely on `public/dirs.json`.
  const dirsFromPublic = await (async () => {
    try {
      const r = await fetch('/default/dirs.json');
      if (!r.ok) return null;
      const json = await r.json();
      return Array.isArray(json) ? json : null;
    } catch {
      return null;
    }
  })();

  if (Array.isArray(dirsFromPublic)) {
    for (const d of dirsFromPublic) await vfs.mkdir(d);
    loadedAny = true;
  } else {
    console.log('[InitialStructure] no public/dirs.json — skipping directory creation');
  }

  // Minimal write-if-missing helper
  const writeIfMissing = async (path: string, content: string) => {
    try {
      const existing = await vfs.readFile(path);
      if (existing) return;
    } catch {
      // ignore
    }

    try {
      await vfs.writeFile(path, content);
    } catch (err) {
      console.warn('[InitialStructure] failed to write', path, err);
    }
  };

  // Attempt to load defaults from the public folder.
  // overwrite: true means always replace the file (useful for app-registry during development)

  const pairFetches: Array<{ url: string; dest: string; isRaw?: boolean; overwrite?: boolean }> = [
    {
      url: '/default/app-registry.json',
      dest: '/system/config/app-registry.json',
      overwrite: true,
    },
    { url: '/default/install-jobs.json', dest: '/system/config/install-jobs.json' },
    { url: '/default/confirmed-apps.json', dest: '/system/config/confirmed-apps.json' },
    { url: '/default/settings.json', dest: '/system/config/settings.json' },
    { url: '/default/users.json', dest: '/system/config/users.json' },
    { url: '/default/user-root-profile.json', dest: '/users/root/profile.json' },
    { url: '/default/user-guest-profile.json', dest: '/users/guest/profile.json' },
    { url: '/default/autorun.json', dest: '/system/config/autorun.json' },
    { url: '/default/audit.log', dest: '/system/logs/audit.log', isRaw: true },
    { url: '/default/desktop.json', dest: '/system/config/desktop.json' },
    { url: '/default/desktop.json', dest: '/users/root/config/desktop.json' },
    { url: '/default/desktop.json', dest: '/users/guest/config/desktop.json' },
    { url: '/default/taskbar.json', dest: '/system/config/taskbar.json' },
    { url: '/default/taskbar.json', dest: '/users/root/config/taskbar.json' },
    { url: '/default/taskbar.json', dest: '/users/guest/config/taskbar.json' },
  ];

  for (const p of pairFetches) {
    try {
      const r = await fetch(p.url);
      if (!r.ok) continue;
      const content = p.isRaw ? await r.text() : JSON.stringify(await r.json(), null, 2);
      if (p.overwrite) {
        // Always overwrite this file
        await vfs.writeFile(p.dest, content);
      } else {
        await writeIfMissing(p.dest, content);
      }
      loadedAny = true;
    } catch {
      // ignore fetch/write errors for individual seed files
    }
  }

  // ========== APPS INSTALLATION FROM ARCHIVES ==========
  // Install apps from public/vfs-apps/*.tar.gz to VFS /apps/{id}/
  await installAppsFromPublic(vfs);

  if (loadedAny) {
    console.log('[InitialStructure] loaded defaults from public/* files');
    return;
  }
}

/**
 * Install apps from public/vfs-apps/*.tar.gz archives to VFS.
 * Each archive contains the full app folder structure.
 */
async function installAppsFromPublic(vfs: any) {
  const { TarGzService } = await import('../archive/targz.service');
  const tarGz = new TarGzService();

  // Load list of apps to install from public/default/apps-to-install.json
  let appIds: string[] = [];
  try {
    const response = await fetch('/default/apps-to-install.json');
    if (response.ok) {
      appIds = await response.json();
      console.log(`[InitialStructure] Loaded ${appIds.length} apps to install`);
    } else {
      console.warn('[InitialStructure] apps-to-install.json not found');
      return;
    }
  } catch (err) {
    console.error('[InitialStructure] Failed to load apps-to-install.json:', err);
    return;
  }

  for (const appId of appIds) {
    const appDir = `/apps/${appId}`;

    // Check if app is already installed (manifest exists)
    try {
      const manifestExists = await vfs.readFile(`${appDir}/manifest.json`);
      if (manifestExists) {
        console.log(`[InitialStructure] App ${appId} already installed, skipping`);
        continue;
      }
    } catch {
      // App not installed, proceed with installation
      console.log(`[InitialStructure] App ${appId} not found in VFS, will install`);
    }

    // Try both .tar.gz and .tar formats
    const formats = ['.tar.gz', '.tar'];
    let success = false;

    for (const ext of formats) {
      const archiveUrl = `/vfs-apps/${appId}${ext}`;

      try {
        // Fetch the archive
        console.log(`[InitialStructure] Fetching ${archiveUrl}`);
        const response = await fetch(archiveUrl);
        if (!response.ok) {
          console.log(`[InitialStructure] Archive not found: ${archiveUrl} (${response.status})`);
          continue;
        }

        const arrayBuffer = await response.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);
        console.log(`[InitialStructure] Archive ${appId} size: ${data.length} bytes`);

        // Extract the archive
        const files = await tarGz.extractTarGz(data);
        console.log(`[InitialStructure] Extracted ${appId}: ${files.length} files`);

        // Ensure app directory exists
        try {
          await vfs.mkdir(appDir);
        } catch {
          // Directory may already exist
        }

        // Write all files to VFS
        for (const file of files) {
          const vfsPath = `${appDir}/${file.path}`;

          // Ensure parent directory exists
          const parentDir = vfsPath.substring(0, vfsPath.lastIndexOf('/'));
          if (parentDir && parentDir !== appDir) {
            try {
              await vfs.mkdir(parentDir);
            } catch {
              // Directory may already exist
            }
          }

          // Write file content - detect text vs binary
          const textExtensions = ['.json', '.js', '.ts', '.css', '.html', '.txt', '.md', '.svg'];
          const isText = textExtensions.some(ext => file.path.endsWith(ext));

          if (isText) {
            const content = new TextDecoder().decode(file.content);
            await vfs.writeFile(vfsPath, content);
          } else {
            await vfs.writeFile(vfsPath, file.content);
          }
        }

        console.log(`[InitialStructure] Installed ${appId}: ${files.length} files`);
        success = true;
        break; // Successfully installed, no need to try other formats
      } catch (err) {
        console.log(`[InitialStructure] Failed to install ${appId} from ${ext}:`, err);
        // Continue to next format
      }
    }

    if (!success) {
      console.error(`[InitialStructure] Could not install ${appId} from any format`);
    }
  }

  console.log('[InitialStructure] Apps installation from archives completed');
}

export default ensureInitialStructure;
