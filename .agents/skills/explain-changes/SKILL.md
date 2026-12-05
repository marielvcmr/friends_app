---
name: explain-changes
description: >-
  Use after every code or file change to present a concise, structured brief
  explaining which files were added or modified, what each file contains, why it
  was added or changed, and how it connects to the previous step.
---

# Explain Code Changes (Post-Change Brief)

After completing any code or configuration change (creating, editing, or deleting files), always include a clear, concise **Change Brief** at the end of your response in Spanish.

## Required Sections

For every change step, cover these four points:

1. **Archivos añadidos / modificados**
   - List each created or modified file with a clickable link.
2. **Qué contiene cada archivo**
   - Summarize in 1–2 concise sentences the responsibility, components, functions, or configuration inside each file.
3. **Por qué se añadió / modificó**
   - Explain the concrete reason for the change (what problem it solves or what requirement it fulfills).
4. **Cómo se conecta con el paso anterior**
   - Explain explicitly how these files build on, import from, configure, or extend what was done in the immediately preceding step.

## Format Guidelines

- Keep each bullet direct and scannable (avoid pasting entire files).
- If multiple files were touched in one step, group them cleanly in a short list or table.
- Always reference the previous step explicitly so the progression of the project stays easy to follow.
