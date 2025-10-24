# Editable HTML Poster — Next.js (App Router) implementation

This is a lightweight implementation of the Editable HTML Poster task.

Setup

- Node & npm required
- From project root (this folder):

```powershell
cd EP/next-app
npm install
npm run dev
```

Overview

- Next.js (App Router) + TypeScript + Tailwind CSS
- Core components:
  - `StageIframe` — renders imported HTML inside a sandboxed iframe (720×720 area) and bridges messages for selection, drag, edit, add, delete.
  - `Toolbar` — import/paste/export/add/delete actions.
  - `PropertiesPanel` — edit selected element attributes and text.

Design notes (SOLID)

- Single Responsibility: components map to UI areas (toolbar, stage, properties).
- Open/Closed: Stage messaging is generic — new message handlers can be added without changing existing contracts.
- Liskov & Interface Segregation: props for components are minimal and specific.
- Dependency Inversion: stage uses postMessage; parent provides higher-level logic.

Limitations & Known Gaps

- This is a focused scaffold demonstrating the required features. It intentionally keeps dependencies minimal.
- Undo/Redo, multi-select, advanced snapping not implemented.
- Security: DOMPurify sanitization is used on import, but full hardening depends on deployment needs.
- Some TypeScript typings are loosened for speed of implementation.

Possible improvements

- Add a small state manager (Zustand) for history/undo-redo.
- Implement image upload replacement to embed files as data URLs.
- Persist projects to localStorage or backend.
