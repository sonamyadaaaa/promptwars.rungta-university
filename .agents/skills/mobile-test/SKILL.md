---
name: mobile-test
description: >-
  Start the Next.js dev server, open the browser subagent at a 360x640 mobile
  viewport, walk through the hero user journey from docs/02-prd.md section 10,
  capture screenshots, and report all visual, UX, accessibility, and functional
  problems. Use when the user invokes /mobile-test.
---

# Mobile Hero Journey Test (`/mobile-test`)

Verify the live application on a `360x640` mobile viewport against the hero user journey in `docs/02-prd.md` section 10.

## Steps

1. **Read the Hero Journey Spec**
   - Read `docs/02-prd.md` section 10 (and relevant UI/UX specs from `docs/01*` if needed) to get the exact steps, expected screens, states, and acceptance criteria for the hero journey.
   - If `docs/02-prd.md` is not present, report the missing file and stop.

2. **Start the Dev Server**
   - Check if a Next.js dev server is already running; if not, start it (e.g., `npm run dev`) as a background daemon (`IsDaemon: true`, `BypassSandbox: true` on Windows so the browser subagent can reach `localhost`).
   - Confirm the server is listening and note the local URL (typically `http://localhost:3000`).

3. **Run the Browser Subagent at `360x640`**
   - Invoke the `browser` subagent with clear instructions to:
     1. Resize/set the browser viewport to `360x640`.
     2. Navigate to the dev server URL.
     3. Walk through every step of the hero journey from `docs/02-prd.md` section 10.
     4. Capture screenshots at each major screen/step (and on any error or layout issue).
     5. Inspect for mobile layout issues (horizontal overflow, clipped text, overlapping elements), accessibility rules from `.agents/rules/sahayak-rules.md` (20px+ body text, 72px+ primary buttons, 56px+ touch targets, icon + word + audio on primary actions, status not by color alone), missing loading/empty/error/low-confidence states, and console/network errors.

4. **Clean Up & Report Problems**
   - Stop the background dev server task if you started it for this test (`manage_task` `kill`).
   - List all observed problems grouped by step/screen, referencing the captured screenshots, console/network errors, and violated PRD or `sahayak-rules.md` requirements.
