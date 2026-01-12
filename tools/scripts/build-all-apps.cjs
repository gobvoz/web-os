#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Build all web-os applications
 */

const appsRoot = path.join(process.cwd(), 'apps');
const systemAppsDir = path.join(appsRoot, 'system');
const userAppsDir = path.join(appsRoot, 'user');

let successCount = 0;
let failCount = 0;

function buildApp(appPath) {
  const appName = path.basename(appPath);

  try {
    console.log(`\n\x1b[36m[${successCount + failCount + 1}] Building ${appName}...\x1b[0m`);
    execSync(`node tools/scripts/build-app.cjs "${appPath}"`, {
      cwd: process.cwd(),
      stdio: 'inherit',
    });
    successCount++;
  } catch (error) {
    console.error(`\x1b[31m✗ Failed to build ${appName}\x1b[0m`);
    failCount++;
  }
}

console.log('\x1b[36m=== Building all applications ===\x1b[0m\n');

// Build system apps
if (fs.existsSync(systemAppsDir)) {
  const systemApps = fs.readdirSync(systemAppsDir);
  console.log(`\x1b[36mSystem apps (${systemApps.length}):\x1b[0m`);

  for (const app of systemApps) {
    const appPath = path.join(systemAppsDir, app);
    if (fs.statSync(appPath).isDirectory()) {
      buildApp(appPath);
    }
  }
}

// Build user apps
if (fs.existsSync(userAppsDir)) {
  const userApps = fs.readdirSync(userAppsDir);
  console.log(`\n\x1b[36mUser apps (${userApps.length}):\x1b[0m`);

  for (const app of userApps) {
    const appPath = path.join(userAppsDir, app);
    if (fs.statSync(appPath).isDirectory()) {
      buildApp(appPath);
    }
  }
}

// Summary
console.log('\n' + '='.repeat(50));
console.log(`\x1b[32m✓ Success: ${successCount}\x1b[0m`);
if (failCount > 0) {
  console.log(`\x1b[31m✗ Failed: ${failCount}\x1b[0m`);
}
console.log('='.repeat(50));

process.exit(failCount > 0 ? 1 : 0);
