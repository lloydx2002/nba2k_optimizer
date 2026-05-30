<!--
  Global SVG defs — render once anywhere in the page.
  BadgeIcon references these by ID (cross-SVG fragment refs work in inline HTML SVG).
-->
<svg
	aria-hidden="true"
	style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;"
>
	<defs>
		<!-- ── Body gradients (light source: top-left) ───────────── -->
		<linearGradient id="badge-body-locked" x1="20%" y1="10%" x2="80%" y2="90%">
			<stop offset="0%"   stop-color="#3a3a58"/>
			<stop offset="55%"  stop-color="#1e1e30"/>
			<stop offset="100%" stop-color="#0e0e1c"/>
		</linearGradient>

		<linearGradient id="badge-body-bronze" x1="20%" y1="10%" x2="80%" y2="90%">
			<stop offset="0%"   stop-color="#f0a060"/>
			<stop offset="45%"  stop-color="#c05820"/>
			<stop offset="100%" stop-color="#5a1e04"/>
		</linearGradient>

		<linearGradient id="badge-body-silver" x1="20%" y1="10%" x2="80%" y2="90%">
			<stop offset="0%"   stop-color="#e8f2ff"/>
			<stop offset="45%"  stop-color="#7888a8"/>
			<stop offset="100%" stop-color="#303048"/>
		</linearGradient>

		<linearGradient id="badge-body-gold" x1="20%" y1="10%" x2="80%" y2="90%">
			<stop offset="0%"   stop-color="#fff4a0"/>
			<stop offset="45%"  stop-color="#c89000"/>
			<stop offset="100%" stop-color="#5a3800"/>
		</linearGradient>

		<linearGradient id="badge-body-hof" x1="20%" y1="10%" x2="80%" y2="90%">
			<stop offset="0%"   stop-color="#e8b0ff"/>
			<stop offset="45%"  stop-color="#7820c0"/>
			<stop offset="100%" stop-color="#1e0640"/>
		</linearGradient>

		<linearGradient id="badge-body-legend" x1="20%" y1="10%" x2="80%" y2="90%">
			<stop offset="0%"   stop-color="#fca5a5"/>
			<stop offset="45%"  stop-color="#c9082a"/>
			<stop offset="100%" stop-color="#450a0a"/>
		</linearGradient>

		<!-- ── Inner radial glow (depth / gemstone effect) ─────── -->
		<radialGradient id="badge-glow-locked" cx="38%" cy="32%" r="55%">
			<stop offset="0%"   stop-color="#5050a0" stop-opacity="0.3"/>
			<stop offset="100%" stop-color="#000000" stop-opacity="0"/>
		</radialGradient>

		<radialGradient id="badge-glow-bronze" cx="38%" cy="32%" r="55%">
			<stop offset="0%"   stop-color="#ffb870" stop-opacity="0.55"/>
			<stop offset="100%" stop-color="#000000" stop-opacity="0"/>
		</radialGradient>

		<radialGradient id="badge-glow-silver" cx="38%" cy="32%" r="55%">
			<stop offset="0%"   stop-color="#ffffff" stop-opacity="0.45"/>
			<stop offset="100%" stop-color="#000000" stop-opacity="0"/>
		</radialGradient>

		<radialGradient id="badge-glow-gold" cx="38%" cy="32%" r="55%">
			<stop offset="0%"   stop-color="#ffe870" stop-opacity="0.6"/>
			<stop offset="100%" stop-color="#000000" stop-opacity="0"/>
		</radialGradient>

		<radialGradient id="badge-glow-hof" cx="38%" cy="32%" r="55%">
			<stop offset="0%"   stop-color="#e090ff" stop-opacity="0.6"/>
			<stop offset="100%" stop-color="#000000" stop-opacity="0"/>
		</radialGradient>

		<radialGradient id="badge-glow-legend" cx="38%" cy="32%" r="55%">
			<stop offset="0%"   stop-color="#fca5a5" stop-opacity="0.65"/>
			<stop offset="100%" stop-color="#000000" stop-opacity="0"/>
		</radialGradient>

		<!-- ── Specular highlight (shared, top-left gloss) ─────── -->
		<linearGradient id="badge-spec" x1="0%" y1="0%" x2="100%" y2="120%">
			<stop offset="0%"   stop-color="#ffffff" stop-opacity="0.30"/>
			<stop offset="42%"  stop-color="#ffffff" stop-opacity="0.06"/>
			<stop offset="43%"  stop-color="#ffffff" stop-opacity="0"/>
		</linearGradient>

		<!-- ── Active / pinned outer glow filter ────────────────── -->
		<filter id="badge-active-glow" x="-30%" y="-30%" width="160%" height="160%">
			<feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur"/>
			<feColorMatrix in="blur" type="matrix"
				values="0.5 0 0.5 0 0.2
				        0   0 1   0 0.2
				        1   0 1   0 1
				        0   0 0   1 0" result="colored"/>
			<feMerge>
				<feMergeNode in="colored"/>
				<feMergeNode in="SourceGraphic"/>
			</feMerge>
		</filter>

		<!-- ── Legend prismatic shimmer overlay ─────────────────── -->
		<linearGradient id="badge-legend-prism" x1="0%" y1="0%" x2="100%" y2="100%">
			<stop offset="0%"   stop-color="#ffffff" stop-opacity="0.18"/>
			<stop offset="50%"  stop-color="#fca5a5" stop-opacity="0.10"/>
			<stop offset="100%" stop-color="#ffffff" stop-opacity="0.05"/>
		</linearGradient>
	</defs>
</svg>
