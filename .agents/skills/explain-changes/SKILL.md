---
name: explain-changes
description: >-
  Use after every code or file change to present a concise, structured brief
  explaining which files were added or modified, what each file contains, why it
  was added or changed, how it connects to the previous step, and for added or
  modified components, their props/args and how they work.
---

# Explain Code Changes (Post-Change Brief)

After completing any code or configuration change (creating, editing, or deleting files), always include a clear, concise **Change Brief** at the end of your response in Spanish.

## Required Sections

For every change step, cover these sections:

1. **Archivos añadidos / modificados**
   - List each created or modified file with a clickable link.
2. **Qué contiene cada archivo**
   - Summarize in 1–2 concise sentences the responsibility, functions, or configuration inside each file.
3. **Componentes añadidos / actualizados (Props y funcionamiento)** *(include whenever UI components are added or changed)*
   - For each component:
     - **Args / Props**: list the main props (name, type/purpose, optional vs required).
     - **Cómo funciona**: briefly explain its internal behavior, visual states, interactions, and which sub-components/icons it composes.
4. **Por qué se añadió / modificó**
   - Explain the concrete reason for the change (what problem it solves or what requirement it fulfills).
5. **Cómo se conecta con el paso anterior**
   - Explain explicitly how these files build on, import from, configure, or extend what was done in the immediately preceding step.

## Format Guidelines

- Keep each bullet direct and scannable (avoid pasting entire files).
- If multiple files were touched in one step, group them cleanly in a short list or table.
- Always reference the previous step explicitly so the progression of the project stays easy to follow.
