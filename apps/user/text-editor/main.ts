export default async function (api: any, payload?: { path?: string }) {
  let filePath = payload?.path ?? null;
  let fileText = '';

  // If a file path is provided, try to read its content
  if (filePath) {
    try {
      const content = await api.vfs.readFile(filePath);
      if (content instanceof Uint8Array) {
        // Convert Uint8Array to string
        const decoder = new TextDecoder('utf-8');
        fileText = decoder.decode(content);
      } else if (typeof content === 'string') {
        fileText = content;
      }
    } catch (e) {
      console.error('Failed to read file:', e);
    }
  }

  // -----------------------
  // Create root container
  // -----------------------
  const root = document.createElement('div');
  root.style.height = '100%';
  root.style.display = 'flex';
  root.style.flexDirection = 'column';
  root.style.background = '#1a1a1a';
  root.style.color = '#fff';
  root.style.fontFamily = 'monospace';

  // Action bar
  const toolbar = document.createElement('div');
  toolbar.style.height = '32px';
  toolbar.style.display = 'flex';
  toolbar.style.alignItems = 'center';
  toolbar.style.gap = '8px';
  toolbar.style.borderBottom = '1px solid #333';
  toolbar.style.padding = '0 8px';
  root.appendChild(toolbar);

  // Save button
  const btnSave = document.createElement('button');
  btnSave.textContent = 'Save';
  toolbar.appendChild(btnSave);

  // Save As button
  const btnSaveAs = document.createElement('button');
  btnSaveAs.textContent = 'Save As';
  toolbar.appendChild(btnSaveAs);

  // Editor panel
  const textarea = document.createElement('textarea');
  textarea.value = fileText;
  textarea.style.flex = '1';
  textarea.style.resize = 'none';
  textarea.style.border = 'none';
  textarea.style.background = '#1a1a1a';
  textarea.style.color = '#fff';
  textarea.style.fontFamily = 'monospace';
  textarea.style.fontSize = '14px';
  textarea.style.padding = '5px 10px';
  textarea.style.outline = 'none';
  textarea.style.whiteSpace = 'pre';
  textarea.style.overflow = 'auto';
  root.appendChild(textarea);

  // -----------------------
  // Helper functions
  // -----------------------

  // Create all parent directories for a given path
  async function ensureParentDirs(path: string) {
    const segments = path.split('/').filter(Boolean);
    let current = '';
    for (let i = 0; i < segments.length - 1; i++) {
      current += '/' + segments[i];
      try {
        await api.vfs.mkdir(current);
      } catch (e) {
        // directory already exists
      }
    }
  }

  // Save file
  async function saveFile(path?: string) {
    let savePath = path ?? filePath;
    if (!savePath) {
      const name = prompt('Enter file name:', 'untitled.txt');
      if (!name) return;
      savePath = '/' + name;
    }
    try {
      await ensureParentDirs(savePath);
      await api.vfs.writeFile(savePath, textarea.value);
      filePath = savePath; // update current file path
      api.ui.updateWindowTitle?.(filePath ? `Editor - ${filePath}` : 'Editor');
      alert('Saved!');
    } catch (e: any) {
      console.error('Save failed:', e);
      alert('Save failed: ' + e.message);
    }
  }

  // -----------------------
  // Button events
  // -----------------------
  btnSave.onclick = () => saveFile();
  btnSaveAs.onclick = async () => {
    const defaultName = filePath?.split('/').pop() ?? 'untitled.txt';
    const newPath = prompt('Enter new file path:', '/' + defaultName);
    if (!newPath) return;
    await saveFile(newPath);
  };

  // -----------------------
  // Open window
  // -----------------------
  api.ui.openWindow({
    title: filePath ? `Editor - ${filePath}` : 'Editor',
    width: 700,
    height: 500,
    content: root,
  });
}
