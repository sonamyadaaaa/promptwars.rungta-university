---
name: phase-check
description: >-
  Audit project implementation progress against a named development phase in
  docs/05-dev-plan.md. Use when the user invokes /phase-check or asks to check
  which tasks in a phase are done, partial, or missing without modifying code.
---

# Phase Check (`/phase-check`)

Read-only audit comparing a named development phase in `docs/05-dev-plan.md` against the current codebase.

## Constraints

- **Do NOT modify any code or project files.** This is a strictly read-only inspection.
- If the user did not specify a phase name or number, ask which phase to check before proceeding.

## Steps

1. **Read the Development Plan**
   - Read `docs/05-dev-plan.md` (if `docs/05-dev-plan.md` does not exist yet, check for the Document 05 `.docx` source in the workspace root and report that `docs/05-dev-plan.md` is missing).
   - Locate the section for the phase named by the user and extract its full task list, deliverables, and requirement IDs (`FR-xxx`, `R-xxx`).

2. **Inspect the Codebase**
   - Search and read the relevant files, routes, components, tests, and config files in the workspace to verify what has actually been implemented.
   - Do not mark a task as done based solely on file names or stubs; inspect the implementation and associated tests.

3. **Report Status**
   Present a clear summary grouped into three sections with file paths and requirement IDs cited:
   - **Done**: Tasks fully implemented and backed by tests/verified behavior.
   - **Partial**: Tasks started or stubbed, noting specifically what exists and what remains incomplete (e.g., missing tests, missing error/loading states, missing validation).
   - **Missing**: Tasks with no corresponding implementation found.
