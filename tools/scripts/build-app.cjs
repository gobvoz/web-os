#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Build script for web-os applications
 * Compiles TypeScript to JavaScript and creates tar.gz archive
 */

const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Usage: npm run build-app <app-path>');
  console.error('Example: npm run build-app apps/system/taskbar');
  process.exit(1);
}

const appPath = path.resolve(args[0]);
const appName = path.basename(appPath);

if (!fs.existsSync(appPath)) {
  console.error(`Error: App path does not exist: ${appPath}`);
  process.exit(1);
}

console.log(`\x1b[36mBuilding app: ${appName}\x1b[0m`);
console.log(`Source: ${appPath}`);

const tempDir = path.join(appPath, 'temp');
const archivePath = path.join(process.cwd(), 'public', 'vfs-apps', `${appName}.tar.gz`);

try {
  // 1. Create temp directory
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true });
  }
  fs.mkdirSync(tempDir);

  // 2. Read manifest to get configuration
  const manifestPath = path.join(appPath, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('manifest.json not found');
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  // 3. Copy static files (icons, styles)
  const staticFiles = fs.readdirSync(appPath);
  for (const file of staticFiles) {
    const ext = path.extname(file);
    if (['.css', '.svg', '.png', '.jpg', '.jpeg', '.ico'].includes(ext)) {
      const srcPath = path.join(appPath, file);
      let destPath = path.join(tempDir, file);

      // Rename style.css to styles.css for consistency
      if (file === 'style.css') {
        destPath = path.join(tempDir, 'styles.css');
      }

      fs.copyFileSync(srcPath, destPath);
      console.log(`\x1b[90m  Copied: ${file}${file === 'style.css' ? ' → styles.css' : ''}\x1b[0m`);
    }
  }

  // 4. Process TypeScript entry file
  const entryFile = manifest.entry || 'main.ts';
  const tsPath = path.join(appPath, entryFile);

  if (!fs.existsSync(tsPath)) {
    throw new Error(`Entry file not found: ${entryFile}`);
  }

  // Remove CSS imports from TypeScript code
  const tsContent = fs.readFileSync(tsPath, 'utf-8');
  const cleanedContent = tsContent
    .split('\n')
    .filter(line => !line.match(/import\s+['"]\.\/.*\.css['"]/))
    .join('\n');

  const tempTsPath = path.join(tempDir, entryFile);
  fs.writeFileSync(tempTsPath, cleanedContent, 'utf-8');

  // 5. Compile TypeScript to JavaScript
  console.log('\x1b[36mCompiling TypeScript...\x1b[0m');
  try {
    execSync(
      `npx tsc ${tempTsPath} --outDir ${tempDir} --module es2020 --target es2020 --removeComments`,
      { cwd: appPath, stdio: 'pipe' },
    );
  } catch (err) {
    // TypeScript may emit warnings but still generate output
    // Only fail if main.js wasn't created
    const jsPath = path.join(tempDir, 'main.js');
    if (!fs.existsSync(jsPath)) {
      throw new Error('TypeScript compilation failed');
    }
  }

  // Remove temporary .ts file
  fs.unlinkSync(tempTsPath);

  console.log('\x1b[32m✓ TypeScript compiled\x1b[0m');

  // 6. Create updated manifest.json for archive
  const archiveManifest = {
    ...manifest,
    entry: 'main.js',
    styles:
      manifest.styles ||
      (fs.existsSync(path.join(tempDir, 'styles.css')) ? ['styles.css'] : undefined),
  };

  fs.writeFileSync(
    path.join(tempDir, 'manifest.json'),
    JSON.stringify(archiveManifest, null, 2),
    'utf-8',
  );

  // 7. Create tar.gz archive
  console.log('\x1b[36mCreating archive...\x1b[0m');
  execSync(`tar -czf "${archivePath}" -C "${tempDir}" .`, { stdio: 'pipe' });

  const stats = fs.statSync(archivePath);
  console.log('\x1b[32m✓ Archive created\x1b[0m');
  console.log(`  Size: ${(stats.size / 1024).toFixed(2)} KB`);
  console.log(`  Path: ${archivePath}`);

  // 8. Cleanup
  fs.rmSync(tempDir, { recursive: true });

  console.log('\x1b[32m\n✓ Build complete!\x1b[0m');
} catch (error) {
  console.error('\x1b[31m✗ Build failed:\x1b[0m', error.message);

  // Cleanup on error
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true });
  }

  process.exit(1);
}
