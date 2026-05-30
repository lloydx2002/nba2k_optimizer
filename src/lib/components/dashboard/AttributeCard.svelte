<script lang="ts">
	import type { AttributeId, Build, GameData } from '$lib/core/types';
	import {
		badgeMeetsHeightRequirement,
		getAttributeCap,
		getBodyCapModifier,
		getCapBreakerBonus,
		getBreakerEfficiencyNote,
		getCapBreakerPointsForBase,
		getMaxPotentialBadgeTier,
		getPotentialBadgeTier,
		getSliderThresholds,
		getWingspanCapModifier
	} from '$lib/core/rules';
	import BadgeIcon from './BadgeIcon.svelte';

	interface Props {
		attr: { id: AttributeId; label: string; min: number; max: number; category: string };
		build: Build;
		data: GameData;
		isHighlighted: boolean;
		activeBadgeId: string | null;
		pinnedBadgeIds: Set<string>;
		onBadgeActivate: (badgeId: string | null, style: string) => void;
		onBadgePin: (badgeId: string) => void;
		onBadgeUnpin: (badgeId: string) => void;
		update: (mutator: (draft: Build) => void) => void;
	}

	let { attr, build, data, isHighlighted, activeBadgeId, pinnedBadgeIds, onBadgeActivate, onBadgePin, onBadgeUnpin, update }: Props = $props();

	const cap = $derived(getAttributeCap(data, build, attr.id));
	const bonus = $derived(getCapBreakerBonus(data, build, attr.id));
	const penalty = $derived(getBodyCapModifier(data, build, attr.id));
	const wingspanMod = $derived(getWingspanCapModifier(data, build, attr.id));
	const thresholds = $derived(getSliderThresholds(data, build, attr.id));

	// Local value — updates immediately for responsive slider/buttons, syncs when build changes externally
	let localValue = $state(build.attributes[attr.id] ?? attr.min);
	$effect(() => { localValue = build.attributes[attr.id] ?? attr.min; });

	// Spec breakers handled in TopBar
	const attributeBreakers = $derived(data.capBreakers.attributeBreakers.filter((b) => b.attributeId === attr.id));

	// Only show badges accessible at the player's current height
	const affectedBadges = $derived(
		data.badges.filter((b) =>
			badgeMeetsHeightRequirement(build, b) &&
			Object.values(b.tiers).some((reqs) => reqs && attr.id in reqs)
		)
	);

	const badgeTiers = $derived(
		affectedBadges.map((badge) => ({
			badge,
			current: getPotentialBadgeTier(data, build, badge),
			max: getMaxPotentialBadgeTier(data, build, badge, attr.id)
		}))
	);

	const hasUpside = $derived(badgeTiers.some((b) => b.current !== b.max));

	// Ordered breaker slots: 1st, 2nd, 3rd etc. Must be selected left-to-right
	const breakerSlots = $derived(
		attributeBreakers.map((breaker, idx) => {
			const equipped = build.capBreakers.attributeBreakerIds.includes(breaker.id);
			const pts = getCapBreakerPointsForBase(breaker.pointsByBase, localValue);
			const eff = getBreakerEfficiencyNote(breaker, localValue);
			const prevEquipped = idx === 0 || build.capBreakers.attributeBreakerIds.includes(attributeBreakers[idx - 1].id);
			const nextEquipped = idx < attributeBreakers.length - 1 && build.capBreakers.attributeBreakerIds.includes(attributeBreakers[idx + 1].id);
			return { breaker, equipped, pts, eff, canEquip: !equipped && prevEquipped, canUnequip: equipped && !nextEquipped };
		})
	);

	function toggleAttributeBreaker(breakerId: string, canEquip: boolean, canUnequip: boolean) {
		update((b) => {
			const isOn = b.capBreakers.attributeBreakerIds.includes(breakerId);
			if (isOn && canUnequip)
				b.capBreakers.attributeBreakerIds = b.capBreakers.attributeBreakerIds.filter((id) => id !== breakerId);
			else if (!isOn && canEquip)
				b.capBreakers.attributeBreakerIds = [...b.capBreakers.attributeBreakerIds, breakerId];
		});
	}

	function applyValue(raw: number) {
		const clamped = Math.max(attr.min, Math.min(raw, cap));
		localValue = clamped;
		update((b) => {
			const c = getAttributeCap(data, b, attr.id);
			b.attributes[attr.id] = Math.max(attr.min, Math.min(raw, c));
		});
	}

	// Arrow-key support: fires when the card div has focus (i.e. user clicked a non-slider area)
	// When the slider itself is focused, the browser handles arrow keys natively — we skip to avoid doubling
	function onCardKeyDown(e: KeyboardEvent) {
		if (document.activeElement instanceof HTMLInputElement) return;
		if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
			e.preventDefault();
			applyValue(localValue + 1);
		} else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
			e.preventDefault();
			applyValue(localValue - 1);
		}
	}

	// Hold-to-repeat for increment/decrement buttons
	let repeatTimer: ReturnType<typeof setTimeout> | undefined;
	let repeatInterval: ReturnType<typeof setInterval> | undefined;

	function startRepeat(delta: number) {
		applyValue(localValue + delta);
		repeatTimer = setTimeout(() => {
			repeatInterval = setInterval(() => applyValue(localValue + delta), 80);
		}, 400);
	}

	function stopRepeat() {
		clearTimeout(repeatTimer);
		clearInterval(repeatInterval);
	}

	const tickColor: Record<string, string> = {
		'badge-unlock': '#6366f1',
		'badge-tier': '#f59e0b',
		'breaker-tier': '#a855f7'
	};

	function tickPct(v: number): number {
		return ((v - attr.min) / Math.max(cap - attr.min, 1)) * 100;
	}
</script>

<div
	class="rounded border bg-zinc-900 p-1.5 transition-all outline-none
		{isHighlighted ? 'border-violet-500 ring-1 ring-violet-500/30' : 'border-zinc-800'}
		focus-within:border-zinc-600"
	tabindex="0"
	role="group"
	aria-label={attr.label}
	onkeydown={onCardKeyDown}
>

	<!-- Header: label | breaker buttons | value / cap -->
	<div class="flex items-center gap-1">
		<span class="min-w-0 flex-1 truncate rounded px-1 py-0.5 text-[11px] font-bold uppercase tracking-wider
			{attr.category === 'finishing'   ? 'bg-orange-950/70  text-orange-300'  :
			 attr.category === 'shooting'    ? 'bg-sky-950/70     text-sky-300'     :
			 attr.category === 'playmaking'  ? 'bg-emerald-950/70 text-emerald-300' :
			 attr.category === 'defense'     ? 'bg-rose-950/70    text-rose-300'    :
			 attr.category === 'rebounding'  ? 'bg-violet-950/70  text-violet-300'  :
			                                   'bg-amber-950/70   text-amber-300'}">
			{attr.label}
		</span>
		<!-- Attribute breaker buttons inline -->
		{#each breakerSlots as { breaker, equipped, pts, eff, canEquip, canUnequip }}
			<button
				class="shrink-0 rounded px-1.5 py-0 text-[9px] font-bold leading-4 transition-all
					{equipped
						? 'bg-indigo-600 text-white'
						: canEquip
							? 'bg-zinc-800 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-200'
							: 'cursor-not-allowed bg-zinc-900 text-zinc-500'}"
				onclick={(e) => { e.stopPropagation(); toggleAttributeBreaker(breaker.id, canEquip, canUnequip); }}
				title="{breaker.label}{eff ? ` · best <${eff.bestBelow} for +${eff.bestPoints}` : ''}"
			>+{pts}{#if eff && equipped}<span class="text-[7px] text-amber-300">⚠</span>{/if}</button>
		{/each}
		<span class="shrink-0 text-sm font-black tabular-nums text-zinc-50">{localValue}</span>
		<span class="shrink-0 text-[9px] text-zinc-400">/{cap}</span>
		{#if wingspanMod !== 0}
			<span class="shrink-0 text-[8px] {wingspanMod > 0 ? 'text-sky-500' : 'text-orange-500'}"
				title="Wingspan modifier">ws{wingspanMod > 0 ? '+' : ''}{wingspanMod}</span>
		{/if}
	</div>

	<!-- Slider + ± buttons + ticks -->
	<div class="relative mt-1 pb-2">
		<div class="flex items-center gap-1">
			<!-- svelte-ignore a11y_mouse_events_have_key_events -->
			<button
				class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 active:bg-zinc-600 select-none"
				onmousedown={() => startRepeat(-1)}
				onmouseup={stopRepeat}
				onmouseleave={stopRepeat}
				aria-label="Decrease"
			>−</button>
			<input
				type="range"
				class="min-w-0 flex-1"
				min={attr.min}
				max={cap}
				bind:value={localValue}
				oninput={() => applyValue(localValue)}
			/>
			<!-- svelte-ignore a11y_mouse_events_have_key_events -->
			<button
				class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 active:bg-zinc-600 select-none"
				onmousedown={() => startRepeat(1)}
				onmouseup={stopRepeat}
				onmouseleave={stopRepeat}
				aria-label="Increase"
			>+</button>
		</div>
		<div class="pointer-events-none absolute left-5 right-5 top-[16px] h-1.5">
			{#each thresholds as tick}
				<div
					class="absolute top-0 w-px"
					style="left:{tickPct(tick.value)}%;height:4px;background:{tickColor[tick.kind]};opacity:0.9;"
					title="{tick.value} · {tick.label}"
				></div>
			{/each}
		</div>
	</div>

	<!-- Badge icon rows -->
	{#if affectedBadges.length > 0}
		<div class="mt-0.5 space-y-0.5">
			<div class="flex flex-wrap gap-0.5">
				{#each badgeTiers as { badge, current }}
					<BadgeIcon
						{badge} tier={current} isPotential={false}
						isActive={activeBadgeId === badge.id}
						isPinned={pinnedBadgeIds.has(badge.id)}
						onActivate={onBadgeActivate} onPin={onBadgePin} onUnpin={onBadgeUnpin}
					/>
				{/each}
			</div>
			{#if hasUpside}
				<div class="flex flex-wrap gap-0.5">
					{#each badgeTiers as { badge, max }}
						<BadgeIcon
							{badge} tier={max} isPotential={true}
							isActive={activeBadgeId === badge.id}
							isPinned={pinnedBadgeIds.has(badge.id)}
							onActivate={onBadgeActivate} onPin={onBadgePin} onUnpin={onBadgeUnpin}
						/>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
