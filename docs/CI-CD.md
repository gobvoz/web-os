# CI/CD Documentation

## Overview

WebOS uses GitHub Actions for continuous integration and deployment. The workflows are automatically triggered on push and pull requests.

## Workflows

### 1. **CI Pipeline** (`.github/workflows/ci.yml`)

Runs on every push and pull request to `main` and `develop` branches.

**Jobs:**

- **Quality Check**
  - Type checking (`tsc --noEmit`)
  - Linting (`eslint`)
  - Format checking (`prettier`)
- **Build**
  - Builds the project
  - Uploads build artifacts
- **Tests**
  - Runs unit tests
  - Runs integration tests (when available)

**Status Badge:**

```markdown
[![CI](https://github.com/gobvoz/web-os/actions/workflows/ci.yml/badge.svg)](https://github.com/gobvoz/web-os/actions/workflows/ci.yml)
```

### 2. **Deploy Pipeline** (`.github/workflows/deploy.yml`)

Automatically deploys to GitHub Pages on push to `main`.

**Jobs:**

- Build production bundle
- Deploy to GitHub Pages

**Live URL:** `https://gobvoz.github.io/web-os/`

### 3. **PR Preview** (`.github/workflows/preview.yml`)

Creates a preview deployment for each pull request.

**Features:**

- Automatic preview on PR open/update
- Preview URL commented on PR
- Cleanup on PR close

**Preview URL:** `https://gobvoz.github.io/web-os/pr-preview/pr-NUMBER/`

## Local Development

### Running Quality Checks

```bash
# Type check
npm run type-check

# Lint
npm run lint

# Format check
npm run format

# Run all checks (same as CI)
npm run ci
```

### Fixing Issues

```bash
# Auto-fix linting issues
npm run lint:fix

# Auto-format code
npm run format:fix
```

## Setup Instructions

### 1. Enable GitHub Pages

1. Go to repository Settings → Pages
2. Source: GitHub Actions
3. Save

### 2. Update Repository Name

In `vite.config.ts`, change the base path:

```typescript
base: process.env.NODE_ENV === 'production' ? '/YOUR-REPO-NAME/' : '/',
```

### 3. Update Dependabot Reviewers

In `.github/dependabot.yml`, update:

```yaml
reviewers:
  - 'gobvoz'
```

### 4. Add Status Badges

Add to README.md:

```markdown
[![CI](https://github.com/gobvoz/web-os/actions/workflows/ci.yml/badge.svg)](https://github.com/gobvoz/web-os/actions/workflows/ci.yml)
[![Deploy](https://github.com/gobvoz/web-os/actions/workflows/deploy.yml/badge.svg)](https://github.com/gobvoz/web-os/actions/workflows/deploy.yml)
```

## Dependabot

Automated dependency updates are configured in `.github/dependabot.yml`.

**Frequency:** Weekly

- NPM packages
- GitHub Actions versions

**Auto-created PRs** will:

- Run CI checks
- Be labeled appropriately
- Assigned to configured reviewers

## Code Quality Tools

### ESLint

Configuration: `eslint.config.js`

Rules:

- TypeScript recommended rules
- No `any` warnings
- Unused vars warnings (with `_` prefix exception)
- No `var`, prefer `const`

### Prettier

Configuration: `.prettierrc.json`

Settings:

- Single quotes
- Semicolons
- 2 space indentation
- 100 character line width
- Trailing commas

### TypeScript

Configuration: `tsconfig.json`

Strict mode enabled with:

- No implicit any
- Strict null checks
- No unused locals/parameters

## Troubleshooting

### Build Fails on CI but Works Locally

1. Check Node.js version (CI uses Node 20)
2. Delete `node_modules` and reinstall: `npm ci`
3. Check for environment-specific code

### Linting Fails

Run locally:

```bash
npm run lint:fix
npm run format:fix
```

### Type Check Fails

Run locally:

```bash
npm run type-check
```

Check for:

- Missing type definitions
- Incorrect imports
- Type errors in new code

### Deploy Fails

1. Check GitHub Pages is enabled
2. Verify `base` path in `vite.config.ts`
3. Check workflow permissions in Settings → Actions

## Best Practices

### Before Committing

```bash
# Run all checks
npm run ci

# Or use git hooks (TODO: add husky)
```

### Pull Request Workflow

1. Create feature branch
2. Make changes
3. Run `npm run ci` locally
4. Push and create PR
5. Wait for CI to pass
6. Check PR preview
7. Request review
8. Merge when approved

### Release Process

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Commit: `git commit -m "chore: release v1.x.x"`
4. Tag: `git tag v1.x.x`
5. Push: `git push --tags`
6. Automatic deploy to production

## Future Enhancements

- [ ] Add Lighthouse CI for performance testing
- [ ] Add visual regression testing
- [ ] Add bundle size monitoring
- [ ] Add code coverage reporting
- [ ] Add security scanning (Snyk/Dependabot Security)
- [ ] Add automated release notes generation
- [ ] Add commit linting (conventional commits)
- [ ] Add pre-commit hooks (husky + lint-staged)
