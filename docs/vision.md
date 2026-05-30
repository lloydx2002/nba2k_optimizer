A dashboard used to help maximize the player's potential, especially to build with cap breakers in mind.

## Layout: single scrollable dashboard (no tabs)

Everything lives on one panel. The user never navigates away from the dashboard to adjust something — all controls and feedback are visible and inline.

---

### Top bar — main drivers

A sticky or prominent row spanning the full width at the top:

- **Position** dropdown (PG, SG, SF, PF, C) — drives all height/weight/wingspan ranges and archetype cap tables.
- **Archetype / Build specialization** dropdown — sets the hard cap for every attribute; as fundamental as position so it belongs here.
- **Height** slider — displayed in feet and inches (e.g. 6'11"). Range is position-dependent.
- **Weight** slider — lbs, position-dependent range.
- **Wingspan** slider — displayed in feet and inches, position-dependent range.

Changing any of these immediately recalculates attribute caps, cap-breaker points, and badge availability across the entire dashboard.

#### Persistent budget counters (live, always visible)

Two counters live in the top bar alongside the drivers:

- **Attribute points remaining** — the total pool minus points already distributed across all sliders. This is the primary optimization constraint; without it the dashboard is just sliders with no trade-off.
- **Badge points remaining** — the badge budget minus points spent on equipped badges at their selected tiers.

Both counters update live on every slider or badge change and use a warning color (e.g. amber) when low, and red if exceeded.

---

### Attribute columns — the core layout unit

Attributes are grouped by category (Finishing, Shooting, Playmaking, Defense, Physical) and laid out as cards within each group. Reading top to bottom within each attribute card:

#### 1. Attribute slider

- Label and current value displayed prominently.
- Effective cap shown inline: `Cap: 88  (base 92 − 4 height penalty + 0 breaker)` so the user always knows why the cap is what it is.
- Slider is clamped to the effective cap and the attribute minimum.
- **Threshold tick marks on the slider track** — notches at every value where something changes for this attribute:
  - Each badge requirement threshold (the minimum needed to unlock, and to reach each higher tier).
  - Each cap-breaker tier breakpoint (the base values where breaker point gain steps down).
  - These tick marks are the single most powerful optimization signal: the user can see "I am 3 points away from unlocking Limitless Range" without any mental math.

#### 2. Cap-breaker rows

Directly below the slider, one row per cap breaker that targets this attribute:

- Cap-breaker name.
- **Live point preview** — how many attribute points it adds at the *current* base value, e.g. `+4 pts`. Recalculates as the slider moves.
- **Efficiency warning** — if the current base value is already in a lower-yield tier (e.g. above 85 when the breaker drops from +4 to +3), show a muted warning: "Best applied below 85 for +4." This prevents wasting a cap breaker by applying it too late.
- A toggle/checkbox to equip it (subject to the specialization-breaker budget).

#### 3. Affected badge chips

Below the cap-breaker rows, every badge that lists this attribute among its requirements:

- Badge name and current potential tier shown with the tier's color (Bronze / Silver / Gold / HOF / Legend).
- **Greyed out** when the attribute value (or any co-requirement) is not met for even Bronze — badge is locked.
- Becomes colored/active as soon as all requirements for Bronze are met.
- **"Distance to next unlock" hint** — a small label under each chip: `+3 → Bronze` or `+5 → Gold`. Shows the marginal cost of the next tier gain in this attribute (assuming co-requirements are already met). Disappears once the badge is at max tier.

#### 4. Multi-attribute badge interaction

Many badges require more than one attribute. When the user **clicks** a badge chip, or **hovers for more than 2 seconds**:

- All other attribute columns that share a requirement for that badge are **highlighted** (colored ring or background tint).
- A **callout** appears anchored to the chip showing the full requirement table for the badge across every tier:

  | Tier   | Attribute A | Attribute B | … |
  |--------|-------------|-------------|---|
  | Bronze | 70          | 65          |   |
  | Silver | 78          | 72          |   |
  | Gold   | 85          | 80          |   |
  | HOF    | 92          | 88          |   |

  - Each cell shows a ✓ (met) or the shortfall (e.g. `−6`) so the user immediately knows what to raise and by how much.
  - The callout dismisses on click-away or mouse leave.

This lets the user see: "to push this badge to HOF I also need to raise Ball Handle to 88 — is that worth the attribute points?"

---

### Badge panel (equipped)

A collapsible section at the bottom of the dashboard (or a side column on wide screens) showing all currently equipped badges:

- Badge name, equipped tier, tier color dot, core/non-core toggle.
- Points cost per badge at the selected tier.
- Running total vs. badge budget (mirrors the counter in the top bar).
- Removing or downgrading a badge here immediately frees badge points and updates potential tier displays above.

---

### Build summary strip

A compact always-visible strip (footer or sidebar) showing:

- Build name (editable inline).
- Position, archetype, height/weight/wingspan.
- Attribute points spent / total.
- Badge points spent / total.
- Validation status — green "Valid" or amber badge listing issues.
- **Copy share link** button and **Save** button.

---

### Other implementation notes

- All height and wingspan measurements in feet and inches (e.g. 6'11").
- Sliders everywhere a continuous numeric value is adjusted.
- All caps, breaker previews, badge states, budget counters, threshold ticks, and distance hints update live on every change — zero stale state.
- 2K26 builder interdependencies: some attributes are influenced by others; cap-breaker point gain is tiered by base value (higher base = fewer points gained). Both must be modeled accurately so the efficiency signals are trustworthy.
- Mobile-usable: thumb-friendly slider targets, critical info readable at 390 px width.
