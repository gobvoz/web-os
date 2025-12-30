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

  const pairFetches: Array<{ url: string; dest: string; isRaw?: boolean }> = [
    { url: '/default/app-registry.json', dest: '/system/config/app-registry.json' },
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
      await writeIfMissing(p.dest, content);
      loadedAny = true;
    } catch {
      // ignore fetch/write errors for individual seed files
    }
  }

  if (loadedAny) {
    console.log('[InitialStructure] loaded defaults from public/* files');
    return;
  }
}

export default ensureInitialStructure;
