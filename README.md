# 🌐 WebOS

> A modern, browser-based operating system built with TypeScript from scratch. Demonstrating Staff-level engineering through custom kernel architecture, reactive UI framework, and pluggable application ecosystem.

[![CI](https://github.com/gobvoz/web-os/actions/workflows/ci.yml/badge.svg)](https://github.com/gobvoz/web-os/actions/workflows/ci.yml)
[![Deploy](https://github.com/gobvoz/web-os/actions/workflows/deploy.yml/badge.svg)](https://github.com/gobvoz/web-os/actions/workflows/deploy.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-ISC-green.svg)](LICENSE)
[![Vite](https://img.shields.io/badge/Vite-7.2-646CFF.svg)](https://vitejs.dev/)
[![Code Style: Prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg)](https://prettier.io/)

## 🎯 Overview

WebOS is a fully functional operating system that runs entirely in the browser. It features:

- **Custom Kernel** with event-driven architecture and service registry
- **Process Management** with lifecycle control and isolation
- **Virtual File System** with IndexedDB persistence
- **Window Manager** with multi-window support
- **Reactive UI Framework** built from scratch (no React/Vue)
- **Application Runtime** with sandboxing and dynamic loading
- **IPC System** with middleware and namespaced channels

This project demonstrates advanced software engineering concepts typically found in real operating systems, adapted for the browser environment.

## ✨ Key Features

### 🧠 Core Architecture

- **Event-Driven Kernel** - Central event bus with middleware pipeline
- **Service Registry** - Dependency injection container for system services
- **Process Manager** - Application lifecycle management (start, stop, isolation)
- **IPC (Inter-Process Communication)** - Secure messaging between applications
- **Sandboxing** - Restricted API access for applications

### 💾 Virtual File System

- **Path Resolution** - Unix-like path structure (`/home`, `/system`, `/tmp`)
- **IndexedDB Storage** - Persistent file storage in the browser
- **File Metadata** - Timestamps, permissions, file types
- **Mount System** - Extensible storage drivers

### 🎨 UI Framework

- **Custom Component System** - Lightweight component abstraction
- **Signal-based Reactivity** - Fine-grained reactive state management
- **Window Manager** - Multi-window support with focus management
- **Desktop Environment** - Taskbar, app launcher, system apps

### 📦 Application Ecosystem

- **Dynamic App Loading** - Load applications on-demand
- **App Registry** - Centralized application management
- **Manifest System** - Declarative app configuration
- **Extension Support** - File type associations and handlers

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/gobvoz/web-os.git
cd web-os

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

## 📁 Project Structure

```
web-os/
├── core/                 # Operating system core
│   ├── kernel/          # Kernel and service registry
│   ├── process/         # Process management
│   ├── ipc/             # Event bus and IPC
│   ├── vfs/             # Virtual file system
│   ├── app/             # Application runtime and loader
│   └── ui/              # Window manager service
├── ui/                  # UI framework and components
│   ├── framework/       # Component system, reactivity
│   ├── windowing/       # Window manager
│   ├── toolkit/         # UI components (Button, Panel)
│   └── desktop/         # Desktop environment
├── apps/                # Built-in applications
│   ├── system/          # System apps (Desktop, Taskbar)
│   └── user/            # User apps (Calculator, Text Editor)
├── docs/                # Documentation
└── tests/               # Test suites
```

## 🛠️ Core Components

### Kernel

The kernel is the heart of WebOS, managing all system services and coordinating between components.

```typescript
import { Kernel } from '@core/kernel/kernel';

const kernel = new Kernel();
await kernel.boot();

// Access services
const events = await kernel.getService('events');
const vfs = await kernel.getService('vfs');
```

### Event Bus (IPC)

The event bus provides a robust messaging system with middleware support.

```typescript
import { IPC } from '@core/ipc/types/ipc-channels.type';

// Listen to events (use constants for type safety)
events.on(IPC.App.Start, payload => {
  console.log('Starting app:', payload.id);
});

// Emit events
events.emit(IPC.App.Start, { id: 'calculator' }, 'kernel');

// Add middleware
events.use(async (payload, ctx, next) => {
  console.log('Event:', ctx.channel);
  await next();
});
```

### Virtual File System

Unix-like file system with persistent storage.

```typescript
const vfs = await kernel.getService('vfs');

// Write file
await vfs.writeFile('/home/user/document.txt', 'Hello World');

// Read file
const content = await vfs.readFile('/home/user/document.txt');

// List directory
const files = await vfs.readDir('/home/user');
```

### Application Runtime

Dynamic application loading with sandboxing.

```typescript
// App manifest
{
  "id": "text-editor",
  "name": "Text Editor",
  "entry": "main.ts",
  "extensions": [".txt", ".md"]
}

// Start application (via IPC)
import { IPC } from '@core/ipc/types/ipc-channels.type';
events.emit(IPC.App.Start, { id: 'text-editor' }, 'kernel');
```

## 🎨 Creating Applications

### Basic Application Structure

```
my-app/
├── manifest.json        # App metadata
└── main.ts             # Entry point
```

### manifest.json

```json
{
  "id": "my-app",
  "name": "My Application",
  "entry": "main.ts",
  "type": "user",
  "extensions": [".custom"]
}
```

### main.ts

```typescript
export default function (sandbox) {
  // Create window
  const window = sandbox.ui.openWindow({
    title: 'My App',
    width: 400,
    height: 300,
  });

  // Create UI
  const container = document.createElement('div');
  container.textContent = 'Hello from My App!';

  window.setContent(container);

  // Use scheduler
  const debouncedSave = sandbox.scheduler.debounce(() => {
    console.log('Auto-saving...');
  }, 1000);

  // IPC communication (apps can use string channels or api.ipc.channels.*)
  sandbox.ipc.on('custom-event', data => {
    console.log('Received:', data);
    debouncedSave();
  });
}
```

## 🏗️ Architecture Highlights

### Event-Driven Design

WebOS uses an event-driven architecture where all components communicate through a central event bus. This provides:

- **Loose coupling** between components
- **Easy testing** and mocking
- **Plugin extensibility**
- **Middleware pipeline** for cross-cutting concerns

### Service-Oriented Architecture

System services are managed through a dependency injection container:

```typescript
// Register service
kernel.services.registerFactory('myService', () => new MyService());

// Get service (lazy-loaded, singleton)
const service = await kernel.getService('myService');
```

### Sandboxed Applications

Applications run in a restricted environment with controlled API access:

- Limited to specific IPC channels
- Cannot access kernel directly
- Permissions-based file system access
- Isolated execution context

## 📚 Documentation

- [Architecture Overview](docs/architecture/)
- [Kernel Internals](docs/kernel/)
- [File System Guide](docs/fs/)
- [UI Framework](docs/ui/)
- [SDK Documentation](docs/sdk/)

## 🧪 Testing

```bash
# Run unit tests
npm test

# Run e2e tests
npm run test:e2e

# Run benchmarks
npm run bench
```

## 🗺️ Roadmap

### Phase 1: Core Architecture ✅

- [x] Event bus with middleware
- [x] Process management
- [x] Service registry
- [x] App runtime and loader
- [ ] Scheduler (throttle, debouncing, frame scheduling)

### Phase 2: UI Platform ⚡ In Progress

- [x] Basic component system
- [x] Signal-based reactivity
- [x] Window manager
- [ ] Advanced layout engine (drag & drop, resize)
- [ ] Extended UI toolkit (ListView, TreeView, Modals)

### Phase 3: File System ✅

- [x] VFS with path resolution
- [x] IndexedDB driver
- [x] File metadata
- [ ] Additional storage drivers (Memory, Remote)
- [ ] Advanced permissions system

### Phase 4: Application Ecosystem ⚡ In Progress

- [x] Core apps (File Manager, Text Editor, Calculator)
- [ ] Plugin system
- [ ] App marketplace
- [ ] SDK and CLI tools

### Phase 5: Platform Engineering 🔜 Planned

- [ ] Backend (Auth, Remote FS)
- [ ] Docker infrastructure
- [ ] CI/CD pipeline
- [ ] Comprehensive test coverage

### Phase 6: Documentation & DX 🔜 Planned

- [ ] Complete API documentation
- [ ] Developer guides
- [ ] CLI tooling (`wos create app`)
- [ ] Video tutorials

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## 📄 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by real operating systems (Linux, Windows, macOS)
- Browser-based OS concepts from ChromeOS
- Extensibility patterns from VS Code

## 💡 Technical Highlights for Portfolio

This project demonstrates:

- **System-level programming** in TypeScript
- **Custom framework development** (no external UI libraries)
- **Advanced architectural patterns** (DI, Event-driven, Service-oriented)
- **Low-level browser APIs** (IndexedDB, Dynamic imports, DOM manipulation)
- **Scalable project structure** for large codebases
- **Performance optimization** (lazy loading, efficient rendering)
- **Security considerations** (sandboxing, permissions)

---

<div align="center">

**[Website](https://web-os.example.com)** • **[Documentation](docs/)** • **[Demo](https://demo.web-os.example.com)**

Built with ❤️ using TypeScript and Vite

</div>
