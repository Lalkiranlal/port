# Portfolio (`port`) — Flow & Typography Analysis Report

- **Live URL:** https://port-two-lac-67.vercel.app/
- **Repository:** `/Users/kiranlalk/Desktop/port` (`https://github.com/Lalkiranlal/port.git`)
- **Latest Upstream Commit:** `a4cacb1` (`main` is up to date with `origin/main`; local working tree contains active uncommitted enhancements)

---

## 1. User Flow Analysis

### 1.1 Entry & Boot Sequence (`src/App.jsx` → `src/components/Loader.jsx`)
- **Current Flow:**
  1. `App` mounts with `loading = true`, rendering `Loader` full-screen (`z-index: 9999`).
  2. `Loader` increments `progress` by `2–6%` every `250ms` (~4.5–8s), then triggers a `1.2s` `scale: 50` zoom-out before calling `onComplete`.
  3. Only after `loading === false` do `TopHud`, `VerticalNavigation`, and `<Canvas><DeveloperRoomScene /></Canvas>` mount.
- **Friction / Risks:**
  - **5–9s Blocking Splash:** No progress percentage or skip option is shown, which increases first-visit bounce risk.
  - **Deferred 3D Mount:** `DeveloperRoomScene` textures (`bg_quantum_observatory.jpg`, `mg_weather_radar_holo.jpg`, etc.) only begin loading *after* `Loader` finishes, potentially causing a brief blank/pop-in frame right after the zoom transition.

### 1.2 Navigation & 3D Scroll Architecture (`src/App.jsx` ↔ `src/components/DeveloperRoomScene.jsx`)
- **Scroll Space:** `ScrollControls` uses `pages={12}` (`1100vh` scrollable range) with 6 anchored sections:
  1. `0.00` (`0vh`) — **Summary / Mission Briefing** (Hero, metrics, Explore Matrix & Copy Email CTAs)
  2. `0.25` (`275vh`) — **Projects / Deployed Matrix** (Filter tabs: All / Vercel / Mobile + scrollable project cards)
  3. `0.45` (`495vh`) — **Skills / Engineering Matrix** (6-card capability grid with proficiency bars)
  4. `0.65` (`715vh`) — **Education / Academic Foundations** (CUSAT MCA & Calicut BSc cards)
  5. `0.80` (`880vh`) — **Experience / Field Operations** (3-role chronology deck)
  6. `0.92` (`1012vh`) — **Contact / Quantum Link** (Copy Email, Direct Email, LinkedIn, GitHub)
- **Camera Anchor Mapping (`CameraController`):**
  - Smoothly lerps camera position & look-at across 6 procedural anchors (`pIntro` → `pProjects` → `pSkills` → `pAbout` → `pExperience` → `pContact`) with hold zones around each section's target offset.
- **Identified Flow Friction Points:**
  1. **Nested Scroll Traps:** `.projects-scroll-box` (`max-height: 74vh; overflow-y: auto`) and `.experience-deck` (`max-height: 68vh; overflow-y: auto`) sit inside `ScrollControls`. Trackpad/mouse-wheel scrolling over these cards traps scroll events until the inner container hits its boundary.
  2. **Per-Frame CustomEvent Dispatch:** `NavListener` dispatches `window.dispatchEvent(new CustomEvent('scroll-update', ...))` inside `useFrame` (60fps), which invokes `setActiveIndex` in `VerticalNavigation` every frame. Throttling or only dispatching when the active section index changes would reduce unnecessary work.
  3. **TopHud Link Target:** `TopHud` labels the right-hand pill `"Vercel Deployments"`, but `href` points to a single project (`https://cloudnet-eight.vercel.app`) rather than scrolling to the Deployed Matrix (`offset: 0.25`) or a Vercel profile.
  4. **DecodeText Initial Blank State (Fixed):** `DecodeText` previously initialized `displayText` to `''` and required `amount: 0.8` in viewport to start decoding, which could leave headings invisible on smaller viewports before scroll thresholds fired. Updated to initialize with `text` and trigger at `amount: 0.25`.

---

## 2. Typographic Audit & Complete Update Applied

### 2.1 Issues Found in Original Typography
1. **Conflicting & Unused Font Imports:** `index.html` loaded `Cinzel Decorative`, `Orbitron`, and `Rajdhani`, while `src/index.css` ignored all three and imported `Inter (400, 600, 800)` + `Oswald (500, 700)` via a render-blocking `@import`.
2. **Faux-Bold Weight Mismatch:** `.hud-title` (`font-weight: 900`) and `.system-header` (`font-weight: 800`) requested weights not included in the `Oswald` (`500;700`) import.
3. **System `monospace` Fallbacks:** 15+ HUD telemetry, badge, tag, and subtitle classes used bare `font-family: monospace`, falling back to Menlo/Courier and clashing with the futuristic HUD aesthetic.
4. **Abrupt Mobile Breakpoint Jumps & Justified Body Copy:** `.system-header` jumped from `4rem` to `2rem !important` at `768px`, and `.system-body` used `text-align: justify` across `max-width: 700px`, creating uneven word spacing.
5. **Missing `tabular-nums` & Gradient Shadow Artifact:** Live clock (`.hud-center-telemetry`), metric counters (`.metric-num`), and date badges (`.exp-badge`) lacked `font-variant-numeric: tabular-nums`. `.main-title` applied `text-shadow` to `-webkit-text-fill-color: transparent`.

### 2.2 Complete Typographic System Implemented
- **Unified Font Loading (`index.html`):** Single non-blocking Google Fonts `<link>` loading:
  - `Orbitron` (`600, 700, 800`) → `--font-display` (Section headers, metric numbers)
  - `Rajdhani` (`500, 600, 700`) → `--font-heading` (HUD titles, card headers, buttons, nav labels)
  - `Inter` (`400, 500, 600, 700`) → `--font-body` (Body paragraphs, experience bullets, descriptions)
  - `JetBrains Mono` (`400, 500, 600, 700`) → `--font-mono` (Telemetry, pipelines, tech tags, badges, subtitles)
- **Fluid `clamp()` Type Scale (`src/index.css`):**
  - `--text-xs` (`0.72rem`–`0.78rem`) through `--text-display` (`2.1rem`–`3.75rem`) for smooth scaling across desktop and mobile without jarring breakpoint overrides.
- **Readability & Polish:**
  - Enabled `-webkit-font-smoothing: antialiased` and `text-rendering: optimizeLegibility`.
  - Switched `.system-body` to left-aligned (`text-align: left`), `max-width: 64ch`, `line-height: 1.68`.
  - Brightened `--color-abyss-purple` to `#9d8cff` for stronger contrast on dark `#030814` surfaces.
  - Added `font-variant-numeric: tabular-nums` to `.hud-center-telemetry`, `.metric-num`, and `.exp-badge`.
  - Fixed `.main-title` glow using `filter: drop-shadow(...)` instead of `text-shadow` on transparent text.
