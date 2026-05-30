<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { AttributeId, BadgeTier } from '$lib/core/types';

	interface Props {
		badge: { id: string; label: string; tiers: object; category: string };
		tier: BadgeTier | null;
		isPotential?: boolean;
		isActive: boolean;
		isPinned: boolean;
		onActivate: (badgeId: string | null, style: string) => void;
		onPin: (badgeId: string) => void;
		onUnpin: (badgeId: string) => void;
	}

	let { badge, tier, isPotential = false, isActive, isPinned, onActivate, onPin, onUnpin }: Props = $props();

	let iconEl: HTMLElement | undefined;
	let hoverTimer: ReturnType<typeof setTimeout> | undefined;

	// Body gradient stops: [highlight, mid, shadow]
	const BODY: Record<string, [string, string, string]> = {
		locked:  ['#3a3a58', '#1e1e30', '#0e0e1c'],
		bronze:  ['#f0a060', '#c05820', '#5a1e04'],
		silver:  ['#e8f2ff', '#7888a8', '#303048'],
		gold:    ['#fff4a0', '#c89000', '#5a3800'],
		hof:     ['#e8b0ff', '#7820b8', '#1e0640'],
		legend:  ['#f87090', '#c9082a', '#4a0016']
	};

	// Inner glow: [color, opacity]
	const GLOW: Record<string, [string, number]> = {
		locked:  ['#5050a0', 0.30],
		bronze:  ['#ffb870', 0.55],
		silver:  ['#ffffff', 0.45],
		gold:    ['#ffe870', 0.60],
		hof:     ['#e090ff', 0.60],
		legend:  ['#f87090', 0.65]
	};

	// Rim and icon colors
	const RIM: Record<string, string> = {
		locked: '#0c0c1a', bronze: '#3a1204', silver: '#1a1a2c',
		gold: '#3a2400', hof: '#160430', legend: '#4a0016'
	};
	const ICON_COLOR: Record<string, string> = {
		locked: '#383858', bronze: '#ffc090', silver: '#e0eeff',
		gold: '#fff4a0', hof: '#f0c0ff', legend: '#f87090'
	};

	const key        = $derived(tier ?? 'locked');
	const rim        = $derived(RIM[key]);
	const iconColor  = $derived(ICON_COLOR[key]);
	const opacity    = $derived(isPotential ? 0.5 : tier ? 1 : 0.2);
	// Unique gradient IDs per badge × tier to avoid conflicts when same badge appears in Now + Max rows
	const gid        = $derived(`${badge.id}-${key}`);

	const HEX       = '20,2 37.5,11.5 37.5,32.5 20,43 2.5,32.5 2.5,11.5';
	const HEX_INNER = '20,5   34.5,13  34.5,31  20,39  5.5,31  5.5,13';
	const HEX_SHINE = '20,5   34.5,13  34.5,22  5.5,22 5.5,13';

	function getStyle(): string {
		if (!iconEl) return '';
		const rect = iconEl.getBoundingClientRect();
		const top = rect.bottom + 6;
		const left = Math.min(rect.left, window.innerWidth - 280);
		return `position:fixed;top:${top}px;left:${left}px;z-index:50;`;
	}

	function onMouseEnter() { hoverTimer = setTimeout(() => onActivate(badge.id, getStyle()), 2000); }
	function onMouseLeave() { clearTimeout(hoverTimer); }
	function onClick(e: MouseEvent) {
		e.stopPropagation(); clearTimeout(hoverTimer);
		isActive ? onActivate(null, '') : onActivate(badge.id, getStyle());
	}
	onDestroy(() => clearTimeout(hoverTimer));
</script>

<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div
	bind:this={iconEl}
	class="relative cursor-pointer select-none transition-all duration-150 hover:scale-110 hover:z-10
		{isActive || isPinned ? 'scale-110 z-10' : ''}"
	style="opacity:{opacity};"
	onclick={onClick} onmouseenter={onMouseEnter} onmouseleave={onMouseLeave}
	title="{badge.label}{tier ? ' · ' + tier.toUpperCase() : ' · locked'}"
>
	<svg viewBox="0 0 40 45" width="32" height="36" xmlns="http://www.w3.org/2000/svg" overflow="visible">

		<!-- Inline defs — self-contained per badge instance, no cross-SVG ref issues -->
		<defs>
			<linearGradient id="{gid}-body" x1="20%" y1="10%" x2="80%" y2="90%">
				<stop offset="0%"   stop-color={BODY[key][0]}/>
				<stop offset="45%"  stop-color={BODY[key][1]}/>
				<stop offset="100%" stop-color={BODY[key][2]}/>
			</linearGradient>
			<radialGradient id="{gid}-glow" cx="38%" cy="32%" r="55%">
				<stop offset="0%"   stop-color={GLOW[key][0]} stop-opacity={GLOW[key][1]}/>
				<stop offset="100%" stop-color="#000000"       stop-opacity="0"/>
			</radialGradient>
			{#if tier === 'legend'}
				<linearGradient id="{gid}-prism" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%"   stop-color="#ffffff" stop-opacity="0.18"/>
					<stop offset="50%"  stop-color="#f87090" stop-opacity="0.10"/>
					<stop offset="100%" stop-color="#ffffff" stop-opacity="0.05"/>
				</linearGradient>
			{/if}
		</defs>

		<!-- Drop shadow -->
		<polygon points={HEX} fill="#000" opacity="0.7" transform="translate(1.5,3)"/>
		<!-- Outer rim -->
		<polygon points={HEX} fill={rim}/>
		<!-- Main body gradient -->
		<polygon points={HEX_INNER} fill="url(#{gid}-body)"/>
		<!-- Inner radial glow -->
		<polygon points={HEX_INNER} fill="url(#{gid}-glow)"/>
		<!-- Top-half specular highlight -->
		<polygon points={HEX_SHINE} fill="white" opacity="0.12"/>
		<!-- Legend prismatic shimmer -->
		{#if tier === 'legend'}
			<polygon points={HEX_INNER} fill="url(#{gid}-prism)"/>
		{/if}
		<!-- Bevel ring -->
		<polygon points={HEX_INNER} fill="none" stroke="white" stroke-width="0.6" opacity="0.18"/>

		<!-- Badge icon -->
		<g fill="none" stroke={iconColor} stroke-width="1.5" stroke-linecap="round"
		   stroke-linejoin="round" opacity={tier ? '1' : '0.25'}>

			{#if badge.id === 'aerial-wizard'}
				<circle cx="20" cy="14" r="2.5"/>
				<line x1="20" y1="16.5" x2="20" y2="24"/>
				<line x1="20" y1="24" x2="17" y2="30"/>
				<line x1="20" y1="24" x2="23" y2="30"/>
				<line x1="13" y1="20" x2="20" y2="22.5"/>
				<line x1="27" y1="20" x2="20" y2="22.5"/>
			{:else if badge.id === 'posterizer'}
				<circle cx="23" cy="13" r="2"/>
				<path d="M23 15 l-3 5 l5-1.5 M20 20 l-2.5 8"/>
				<circle cx="15" cy="18" r="1.8"/>
				<line x1="15" y1="20" x2="15" y2="28"/>
				<path d="M27 20 l2 4"/>
			{:else if badge.id === 'masher'}
				<path d="M16 22 l0-5 q0-2 2-2 t2 2 l0 1.5 q1-1.5 2.5-1 t2 2.5 l0-1 q0-2 2-2 t2 3 l0 4 q0 4-3 6 l-5 0 q-3 0-4.5-4 Z"/>
				<line x1="14" y1="30" x2="26" y2="30"/>
			{:else if badge.id === 'limitless-range'}
				<circle cx="13" cy="30" r="4" fill={iconColor} fill-opacity="0.15"/>
				<path d="M11 32 Q10 15 27 13"/>
				<line x1="27" y1="13" x2="34" y2="13"/>
				<path d="M31 16 q3-1 1.5-5"/>
			{:else if badge.id === 'deadeye'}
				<circle cx="20" cy="22" r="7.5"/>
				<circle cx="20" cy="22" r="2.5" fill={iconColor} fill-opacity="0.4"/>
				<line x1="20" y1="12" x2="20" y2="14.5"/>
				<line x1="20" y1="29.5" x2="20" y2="32"/>
				<line x1="10" y1="22" x2="12.5" y2="22"/>
				<line x1="27.5" y1="22" x2="30" y2="22"/>
			{:else if badge.id === 'green-machine'}
				<rect x="16.5" y="12" width="7" height="4.5" rx="1.2" fill={iconColor} fill-opacity="0.2"/>
				<rect x="16.5" y="19" width="7" height="4.5" rx="1.2" fill={iconColor} fill-opacity="0.2"/>
				<rect x="16.5" y="26" width="7" height="4.5" rx="1.2" fill={iconColor} fill-opacity="0.2"/>
				<rect x="16.5" y="12" width="7" height="4.5" rx="1.2"/>
				<rect x="16.5" y="19" width="7" height="4.5" rx="1.2"/>
				<rect x="16.5" y="26" width="7" height="4.5" rx="1.2"/>
				<line x1="23.5" y1="14.25" x2="27" y2="14.25"/>
				<line x1="23.5" y1="21.25" x2="29" y2="21.25"/>
				<line x1="23.5" y1="28.25" x2="26" y2="28.25"/>
			{:else if badge.id === 'ankle-assassin'}
				<path d="M11 18 Q16 18 20 24 Q24 30 29 30"/>
				<polyline points="26,27 29,30 26,33"/>
				<path d="M11 30 Q16 30 20 24"/>
				<polyline points="8,27 11,30 8,33"/>
			{:else if badge.id === 'handles-for-days'}
				<circle cx="20" cy="22" r="5" fill={iconColor} fill-opacity="0.12"/>
				<circle cx="20" cy="22" r="5"/>
				<path d="M20 17 Q13 16 12 22 Q13 28 20 27"/>
				<path d="M20 17 Q27 16 28 22 Q27 28 20 27"/>
				<path d="M13 29 Q11 32 13 34"/>
				<path d="M27 29 Q29 32 27 34"/>
			{:else if badge.id === 'dimer'}
				<circle cx="13" cy="26" r="4" fill={iconColor} fill-opacity="0.12"/>
				<circle cx="13" cy="26" r="4"/>
				<path d="M17 24 Q22 17 28 18"/>
				<polyline points="25,15 28,18 25,21"/>
				<line x1="13" y1="15" x2="13" y2="12"/>
				<line x1="28" y1="18" x2="28" y2="15"/>
			{:else if badge.id === 'glove'}
				<path d="M16 31 l0-9 q0-2.5 2-2.5 t2 2.5 M20 22 l0-8.5 q0-2.5 2-2.5 t2 2.5 M24 24 l0-6.5 q0-2.5 2-2.5 t2 2.5 l0 6.5"/>
				<path d="M16 31 q0 3.5 4 3.5 t4-3.5"/>
				<path d="M11 26 q0-4.5 5-4.5"/>
			{:else if badge.id === 'clamps'}
				<path d="M11 16 Q11 12 20 12 Q29 12 29 16"/>
				<path d="M11 28 Q11 32 20 32 Q29 32 29 28"/>
				<line x1="11" y1="16" x2="11" y2="28"/>
				<line x1="29" y1="16" x2="29" y2="28"/>
				<line x1="16" y1="12" x2="16" y2="32"/>
				<line x1="24" y1="12" x2="24" y2="32"/>
			{:else if badge.id === 'anchor'}
				<circle cx="20" cy="15" r="3.5"/>
				<line x1="20" y1="18.5" x2="20" y2="33"/>
				<line x1="13" y1="22" x2="27" y2="22"/>
				<path d="M13 33 Q14 36 20 31"/>
				<path d="M27 33 Q26 36 20 31"/>
			{:else if badge.category === 'finishing'}
				<line x1="12" y1="17" x2="28" y2="17"/>
				<line x1="27" y1="11" x2="27" y2="17"/>
				<circle cx="19" cy="26" r="5" fill={iconColor} fill-opacity="0.1"/>
				<circle cx="19" cy="26" r="5"/>
				<path d="M13 17 l1.5 5 l2-3.5 l2 5 l2-3.5 l2 3.5 l1.5-5"/>
			{:else if badge.category === 'shooting'}
				<circle cx="13" cy="30" r="4.5" fill={iconColor} fill-opacity="0.1"/>
				<circle cx="13" cy="30" r="4.5"/>
				<path d="M17 27.5 Q15 14 28 13"/>
				<line x1="28" y1="13" x2="34" y2="13"/>
			{:else if badge.category === 'playmaking'}
				<circle cx="12" cy="26" r="4" fill={iconColor} fill-opacity="0.1"/>
				<circle cx="12" cy="26" r="4"/>
				<path d="M16 24 Q22 13 28 20"/>
				<polyline points="25,17 28,20 25,23"/>
			{:else if badge.category === 'defense'}
				<path d="M20 13 L28 17.5 L28 27 Q28 33.5 20 36 Q12 33.5 12 27 L12 17.5 Z" fill={iconColor} fill-opacity="0.1"/>
				<path d="M20 13 L28 17.5 L28 27 Q28 33.5 20 36 Q12 33.5 12 27 L12 17.5 Z"/>
				<polyline points="16,23 19,27.5 25,19.5"/>
			{:else if badge.category === 'rebounding'}
				<path d="M12 22 Q12 14 20 14 Q28 14 28 22"/>
				<polyline points="17,17 12,22 7,17"/>
				<polyline points="23,17 28,22 33,17"/>
				<circle cx="20" cy="30" r="4" fill={iconColor} fill-opacity="0.15"/>
				<circle cx="20" cy="30" r="4"/>
			{:else if badge.category === 'general'}
				<path d="M20 13 l2.5 6 l6.5 0 l-5 4 l2 6.5 L20 26 l-6 3.5 l2-6.5 l-5-4 l6.5 0 Z" fill={iconColor} fill-opacity="0.2"/>
				<path d="M20 13 l2.5 6 l6.5 0 l-5 4 l2 6.5 L20 26 l-6 3.5 l2-6.5 l-5-4 l6.5 0 Z"/>
			{:else}
				<path d="M23 12 L16 23 L22 23 L15 36 L28 21 L22 21 Z" fill={iconColor} fill-opacity="0.2"/>
				<path d="M23 12 L16 23 L22 23 L15 36 L28 21 L22 21 Z"/>
			{/if}
		</g>

		<!-- Potential dashed ring -->
		{#if isPotential && !isActive && !isPinned}
			<polygon points={HEX} fill="none" stroke="white" stroke-width="1" stroke-dasharray="3 2" opacity="0.25"/>
		{/if}
		<!-- Active / pinned ring -->
		{#if isActive || isPinned}
			<polygon points={HEX} fill="none" stroke="#818cf8" stroke-width="2" opacity="0.95"/>
		{/if}
		<!-- Pin dot -->
		{#if isPinned}
			<circle cx="35" cy="6" r="3.5" fill="#818cf8"/>
			<line x1="35" y1="4" x2="35" y2="6.5" stroke="#fff" stroke-width="1.2"/>
		{/if}
	</svg>
</div>
