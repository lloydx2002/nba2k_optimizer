# NBA 2K26 Player Creator — Project Scope

> **Status:** Draft for review  
> **Last updated:** 2026-05-29  
> **Purpose:** Align on what we are building, what we are not building, and in what order.

---

## 1. Vision

> **Source of truth:** [`docs/vision.md`](vision.md)

Build a **web-first build optimizer dashboard** that helps players **maximize attribute potential with cap breakers** — position and body size drive caps and potential badges; specialization and cap-breaker picks show how many attribute points you gain.

### 1.1 One-line pitch

*“Plan your 2K26 build around cap breakers — see attribute caps, potential badges, and specialization choices before you spend points in-game.”*

### 1.2 Goals

| Goal | Why it matters |
|------|----------------|
| **Faster build planning** | Reduce trial-and-error in-game (VC, rep grind, wrong archetype). |
| **Shareable builds** | Community links, images, or JSON for friends / content creators. |
| **Offline reference** | Works on phone/desktop when the game isn’t open. |
| **Clear constraints** | Mirror 2K-style caps (height vs position, badge limits) so plans are realistic. |

### 1.3 Non-goals (explicit)

- Not a game mod, cheat, or VC generator.
- Not real-time sync with 2K servers or accounts (unless added much later with official APIs — none assumed today).
- Not photorealistic 3D face sculpting on day one (see [§6 Phases](#6-phased-roadmap)).
- Not legal use of NBA / 2K / player likeness assets without proper licensing.

---

## 2. Target users

| Persona | Needs | Success signal |
|---------|--------|----------------|
| **Casual MyPLAYER** | Simple archetype picker + “meta or fun” presets | Creates first build in &lt; 5 min |
| **Competitive / Rec player** | Accurate caps, badge math, position meta | Shares build link; others clone it |
| **Content creator** | Export image/card, readable stats | Uses export in stream / thumbnail |
| **Theorycrafter** | Compare two builds side-by-side | Saves multiple variants per slot |

**Primary platform (decide):** ☐ Web only ☐ Web + PWA ☐ Native later

---

## 3. Reference: what we mirror from 2K26

Use this as a **feature checklist**, not a promise to ship everything in v1. Mark each row when scoping a phase.

### 3.1 Creator flow (in-game order, approx.)

1. **Identity** — name, nickname, jersey number, home country, college / prior team (cosmetic).
2. **Position & size** — PG–C, height, weight, wingspan (with position-dependent ranges).
3. **Play style / archetype** — primary identity (e.g. shot creator, lock, big) and sub-specializations as 2K26 defines them.
4. **Attributes** — category caps tied to height/position/archetype; individual stat sliders within caps.
5. **Badges** — tier (bronze/silver/gold/HOF), core vs non-core limits, badge points budget.
6. **Takeover** — selection (if still a distinct step in 2K26).
7. **Appearance** — preset → fine tune: head, skin, hair, facial hair, tattoos, accessories.
8. **Animations** — dribble moves, park size-up, jump shot, free throw, celebrations (reference IDs or names).
9. **Summary & export** — review sheet before “creating” in our app (save/share).

### 3.2 Systems we must model (data + rules)

| System | Scope detail |
|--------|----------------|
| **Position ↔ height/weight/wingspan** | Min/max per position; outliers flagged invalid. |
| **Archetype ↔ attribute caps** | Starting template + max per category; changing archetype may reset or warn. |
| **Badge budget** | Total points; per-tier costs; core badge count limits. |
| **Attribute ↔ badge gates** | e.g. “HOF Limitless Range requires 3PT ≥ X” — maintain as rule table. |
| **Overall (OVR) estimate** | Optional calculated rating from attributes + badges (formula TBD, labeled *estimate*). |
| **Cap breakers** | Specialization count + specialization breakers + attribute breakers; points gained scale with base attribute level. |
| **Potential vs equipped badges** | Potential list from current attributes (tier-colored); equipped list separate. |
| **Body-driven caps** | Height/weight/wingspan per position; height above ideal reduces selected caps (draft formula). |
| **Units** | Display height/wingspan as feet and inches (e.g. 6'11"). |

> **Action:** Maintain game-accurate numbers in versioned data files (e.g. `src/lib/data/2k26-launch.json`) so patches can update rules without rewriting UI.

---

## 4. Product scope by module

Each module has **Must (MVP)**, **Should (v1.1)**, **Could (later)**, **Won’t (v1)**.

### 4.1 Build planner (attributes + archetype)

| Item | Priority | Notes |
|------|----------|-------|
| Pick position | **Must** | Drives all caps |
| Pick archetype / build name | **Must** | Load template attributes |
| Attribute sliders with live caps | **Must** | Disable or clamp over cap |
| Remaining points / cap display | **Must** | |
| Preset builds (“meta templates”) | **Should** | Curated, labeled patch version |
| Side-by-side compare (2 builds) | **Should** | |
| Import from JSON / share URL | **Could** | |
| Auto-optimize for badge X | **Won’t** | Avoid “solver bot” scope creep |

### 4.2 Badge planner

| Item | Priority | Notes |
|------|----------|-------|
| Badge list with tiers | **Must** | Filter by category |
| Points remaining | **Must** | |
| Core vs non-core enforcement | **Must** | |
| Requirement tooltips (attr min) | **Should** | Link to attribute module |
| “Recommended for archetype” tags | **Could** | Community or editorial |
| Full badge synergy engine | **Won’t** | Too game-patch-sensitive for v1 |

### 4.3 Appearance (look)

| Item | Priority | Notes |
|------|----------|-------|
| Preset faces / body types | **Must** | 2D avatar or illustrated silhouette OK for MVP |
| Skin tone, hair style, facial hair | **Must** | Enum selections, not sculpt |
| Height / weight / wingspan (linked to build) | **Must** | Single source of truth with §4.1 |
| Tattoos (zones + design id) | **Should** | |
| Accessories (arm sleeve, headband, etc.) | **Could** | |
| Face scan upload | **Won’t** | Legal + tech heavy |

### 4.4 Identity & animations

| Item | Priority | Notes |
|------|----------|-------|
| Player name, jersey # | **Must** | |
| Animation picks (dropdown by category) | **Should** | Store IDs + display names |
| Takeover selection | **Should** | If distinct in 2K26 data |
| Voice / personality (if in 2K26) | **Could** | |

### 4.5 Save, share, library

| Item | Priority | Notes |
|------|----------|-------|
| Local save (browser) | **Must** | No account required |
| Named slots (e.g. 3 builds) | **Must** | |
| Share link (encoded build) | **Should** | Compress JSON in URL hash |
| Export PNG “build card” | **Should** | For creators |
| User accounts + cloud sync | **Could** | |
| Public gallery / trending | **Could** | Moderation needed |

### 4.6 Content & data maintenance

| Item | Priority | Notes |
|------|----------|-------|
| Patch version selector (e.g. Launch / S1) | **Should** | |
| Changelog when data updates | **Should** | |
| Community-submitted builds | **Could** | |
| Scraping 2K assets or rosters | **Won’t** | |

---

## 5. User journeys

### 5.1 Journey A — “New build from scratch”

```mermaid
flowchart LR
  A[Land on home] --> B[New build]
  B --> C[Position + size]
  C --> D[Archetype]
  D --> E[Attributes]
  E --> F[Badges]
  F --> G[Appearance]
  G --> H[Review]
  H --> I[Save / Share]
```

**Acceptance criteria**

- User cannot proceed with invalid height for position (inline error).
- Review page shows one summary: identity, size, key attributes, badge list, OVR estimate.
- Save persists after refresh (local).

### 5.2 Journey B — “Clone shared build”

1. Open share URL → decode build payload.
2. Load into editor with “cloned from …” label.
3. User edits → saves as new slot.

### 5.3 Journey C — “Compare meta options”

1. Open library → select two builds.
2. Split view: attributes diff, badge diff, size diff.
3. Optional: duplicate winner to new slot.

---

## 6. Phased roadmap

### Phase 0 — Foundation (1–2 weeks)

- [ ] Repo scaffold, lint, deploy preview
- [ ] Versioned game data schema + one filled patch file (manual entry OK)
- [ ] Core types: `Build`, `Position`, `Archetype`, `AttributeSet`, `BadgeLoadout`
- [ ] Empty UI shell with navigation matching [§3.1](#31-creator-flow-in-game-order-approx)

**Exit:** Can load JSON rules and display position height ranges.

### Phase 1 — MVP “Build sheet” (2–4 weeks)

- [ ] Position, size, archetype, attributes with caps
- [ ] Badge picker with budget + core limits
- [ ] Local save (3 slots) + review page
- [ ] Simple 2D avatar preview (preset-based)

**Exit:** User completes Journey A without appearance fine-detail.

### Phase 2 — Share & polish (2–3 weeks)

- [ ] Share URL encode/decode
- [ ] Build card PNG export
- [ ] Compare two builds
- [ ] Preset templates + patch selector

**Exit:** Journey B and C work.

### Phase 3 — Appearance depth (optional)

- [ ] Hair / tattoos / accessories enums
- [ ] Animation catalog
- [ ] Richer avatar preview

### Phase 4 — Community (optional)

- [ ] Accounts, cloud saves, public gallery
- [ ] Moderation + reporting

---

## 7. Data model (draft)

```ts
// Conceptual — implementation language TBD

interface Build {
  id: string;
  meta: {
    name: string;
    nickname?: string;
    jerseyNumber?: number;
    createdAt: string;
    updatedAt: string;
    gamePatch: string; // e.g. "2k26-launch"
  };
  identity: {
    position: "PG" | "SG" | "SF" | "PF" | "C";
    handedness?: "left" | "right";
  };
  body: {
    heightInches: number;
    weightLbs: number;
    wingspanInches: number;
  };
  archetypeId: string;
  attributes: Record<AttributeId, number>;
  badges: Array<{ badgeId: string; tier: BadgeTier; isCore: boolean }>;
  appearance: {
    presetId: string;
    skinToneId: string;
    hairId: string;
    facialHairId?: string;
    tattooIds?: string[];
  };
  animations?: Record<AnimationCategory, string>;
  takeoverId?: string;
}
```

**Rule engine:** Pure functions `getCaps(build)`, `validate(build)`, `estimateOvr(build)` tested against fixture builds.

---

## 8. UX principles

1. **Game-familiar layout** — Step order similar to 2K26 so muscle memory transfers.
2. **Constraints first** — Show why a slider is capped (“PF max Speed at 6'10””).
3. **Estimate, don’t promise** — Label OVR and meta tags as community/approximate.
4. **Mobile-usable** — Thumb-friendly sliders; critical path works on 390px width.
5. **Fast share** — One tap copy link + one tap export image.

---

## 9. Technical direction (decisions needed)

Fill in before implementation:

| Decision | Options | Choice |
|----------|---------|--------|
| Framework | Next.js, Vite+React, SvelteKit, other | SvelteKit |
| Styling | Tailwind, CSS modules, UI kit | Tailwind |
| State | Svelte stores, URL state, other | Svelte stores |
| Persistence | localStorage, IndexedDB, backend | localStorage |
| Hosting | Vercel, static CDN, VPS | ☐ |
| Avatar preview | SVG parts, Canvas, static PNG layers, 3D (later) | SVG parts (MVP) |

**Recommended default for speed:** SvelteKit + TypeScript + Tailwind + Svelte stores + localStorage + Vitest for rule engine.

---

## 10. Legal & branding

- Working title: **“NBA2K Build Lab”** (rename if needed).
- Disclaimer on every page/footer: *Unofficial fan tool; not affiliated with 2K or the NBA.*
- No official logos, jersey photos, or scanned player faces without license.
- User-generated names only; no default real NBA player builds in gallery without rights.

---

## 11. Success metrics

| Metric | MVP target |
|--------|------------|
| Time to first saved build | &lt; 5 minutes median |
| Share link open → editable | &lt; 3 seconds |
| Invalid builds submitted | 0% (blocked in UI) |
| Data patch update effort | &lt; 1 day for balance-only changes |

---

## 12. Open questions (resolve before Phase 1)

1. **Accuracy bar:** Community approximations OK, or must match 2K26 datamine / guide exactly?
2. **Game modes:** Park / Rec / Pro-Am only, or include MyNBA / offline?
3. **Monetization:** Free only, ads, tip jar, premium cloud saves?
4. **Auth:** Anonymous-only for MVP, or accounts from day one?
5. **Avatar fidelity:** Silhouette + icons enough for MVP?
6. **Who maintains patch data:** You manually, or crowdsource with review?
7. **Name:** Final product name and domain?

---

## 13. Appendix A — MVP feature checklist

Copy into issues / project board:

- [ ] Home + “New build”
- [ ] Position & body size with validation
- [ ] Archetype selection + template load
- [ ] Attribute editor with caps
- [ ] Badge editor with budget
- [ ] Review summary + OVR estimate (optional)
- [ ] Local save (3 slots)
- [ ] Basic appearance presets
- [ ] Patch version in data file
- [ ] Disclaimer + responsive layout

---

## 14. Appendix B — Data file outline

```json
{
  "patchId": "2k26-launch",
  "label": "2K26 Launch",
  "positions": {},
  "archetypes": [],
  "attributes": [],
  "badges": [],
  "badgeCosts": {},
  "animationCatalog": [],
  "appearancePresets": []
}
```

---

## 15. Revision log

| Date | Author | Change |
|------|--------|--------|
| 2026-05-29 | — | Initial scope draft |

---

*Next step:* Answer [§12 Open questions](#12-open-questions-resolve-before-phase-1), check priorities in [§4](#4-product-scope-by-module), then lock Phase 0–1 and scaffold the repo.
