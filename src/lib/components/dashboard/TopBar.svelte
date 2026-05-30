<script lang="ts">
	import { formatFeetInches } from '$lib/core/units';
	import { getBreakerEfficiencyNote, getCapBreakerPointsForBase } from '$lib/core/rules';
	import { isArchetypeEligible } from '$lib/core/archetypes';
	interface Props {
		build: Build;
		data: GameData;
		attributePointsSpent: number;
		ovr: number;
		update: (mutator: (draft: Build) => void) => void;
	}

	let { build, data, attributePointsSpent, ovr, update }: Props = $props();

	const pos = $derived(data.positions[build.identity.position]);
	const selectedArchetype = $derived(data.archetypes.find((a) => a.id === build.archetypeId));
	const eligibleArchetypes = $derived(() => data.archetypes.filter((a) => isArchetypeEligible(a, build)));
	const selectedArchetypeIsEligible = $derived(() => selectedArchetype ? isArchetypeEligible(selectedArchetype, build) : true);

	// Local selected spec — updates immediately on click AND stays in sync with incoming build prop
	let selectedSpecId = $state<string | null>(build.capBreakers.specializationIds[0] ?? null);
	$effect(() => { selectedSpecId = build.capBreakers.specializationIds[0] ?? null; });

	// Local body values for responsive sliders
	let localHeight   = $state(build.body.heightInches);
	let localWeight   = $state(build.body.weightLbs);
	let localWingspan = $state(build.body.wingspanInches);
	$effect(() => { localHeight   = build.body.heightInches; });
	$effect(() => { localWeight   = build.body.weightLbs; });
	$effect(() => { localWingspan = build.body.wingspanInches; });

	// Wingspan is constrained to height ± 6" — derived dynamically from current height
	const wsMin = $derived(Math.max(pos.wingspanInches?.min ?? 25, localHeight - 6));
	const wsMax = $derived(Math.min(pos.wingspanInches?.max ?? 99, localHeight + 6));

	function clampWingspan() {
		localWingspan = Math.max(wsMin, Math.min(wsMax, localWingspan));
	}

	function applyHeight(raw: number) {
		localHeight = Math.max(pos.heightInches.min, Math.min(raw, pos.heightInches.max));
		clampWingspan();
		update((b) => { b.body.heightInches = localHeight; b.body.wingspanInches = localWingspan; });
	}

	function applyWeight(raw: number) {
		if (!pos.weightLbs) return;
		localWeight = Math.max(pos.weightLbs.min, Math.min(raw, pos.weightLbs.max));
		update((b) => { b.body.weightLbs = localWeight; });
	}

	function applyWingspan(raw: number) {
		localWingspan = Math.max(wsMin, Math.min(raw, wsMax));
		update((b) => { b.body.wingspanInches = localWingspan; });
	}

	// Hold-to-repeat for ± buttons — fn is a zero-arg closure so it always reads current $state
	let bodyRepeatTimer: ReturnType<typeof setTimeout> | undefined;
	let bodyRepeatInterval: ReturnType<typeof setInterval> | undefined;

	function startBodyRepeat(fn: () => void) {
		fn();
		bodyRepeatTimer = setTimeout(() => {
			bodyRepeatInterval = setInterval(fn, 80);
		}, 400);
	}

	function stopBodyRepeat() {
		clearTimeout(bodyRepeatTimer);
		clearInterval(bodyRepeatInterval);
	}

	// Position-appropriate starting archetype — archetype still doesn't drive body caps,
	// but using a guard build on a C would give a misleadingly low OVR from the start
	const POSITION_ARCHETYPE: Record<Position, string> = {
		PG: 'floor-general', SG: 'sharpshooter', SF: 'two-way',
		PF: 'post-scorer',   C:  'rim-protector'
	};

	function setPosition(p: Position) {
		const range     = data.positions[p];
		const archetype = data.archetypes.find((a) => a.id === POSITION_ARCHETYPE[p]) ?? data.archetypes[0];

		// Default to ideal height for the position — not the minimum
		const idealH = range.heightInches.ideal
			?? Math.round((range.heightInches.min + range.heightInches.max) / 2);

		// Keep user's current height only if it's within the new position's range;
		// otherwise reset to ideal so you don't get a 6'6" center
		localHeight = (localHeight >= range.heightInches.min && localHeight <= range.heightInches.max)
			? localHeight
			: idealH;

		// Weight: keep if in range, else midpoint
		const midWeight = Math.round(((range.weightLbs?.min ?? 200) + (range.weightLbs?.max ?? 250)) / 2);
		localWeight = range.weightLbs
			? (localWeight >= range.weightLbs.min && localWeight <= range.weightLbs.max ? localWeight : midWeight)
			: localWeight;

		// Wingspan: constrained to localHeight ± 6 (within position absolute range)
		const newWsMin = Math.max(range.wingspanInches?.min ?? 25, localHeight - 6);
		const newWsMax = Math.min(range.wingspanInches?.max ?? 99, localHeight + 6);
		localWingspan = (localWingspan >= newWsMin && localWingspan <= newWsMax)
			? localWingspan
			: Math.min(newWsMax, Math.max(newWsMin, localHeight + 2));

		update((b) => {
			b.identity.position   = p;
			b.body.heightInches   = localHeight;
			b.body.weightLbs      = localWeight;
			b.body.wingspanInches = localWingspan;
			b.archetypeId         = archetype.id;
			b.attributes          = { ...archetype.defaultAttributes };
		});
	}

	function setArchetype(archetypeId: string) {
		update((b) => {
			b.archetypeId = archetypeId;
			const spec = data.archetypes.find((a) => a.id === archetypeId);
			if (!spec) return;
			b.attributes = { ...spec.defaultAttributes };
		});
	}

	function setSpecializationCount(count: number) {
		update((b) => {
			b.capBreakers.specializationCount = count;
			if (b.capBreakers.specializationIds.length > count)
				b.capBreakers.specializationIds = b.capBreakers.specializationIds.slice(0, count);
		});
	}

	// Single-select: clicking the active spec deselects; clicking another switches
	function selectSpec(breakerId: string) {
		const next = selectedSpecId === breakerId ? null : breakerId;
		selectedSpecId = next; // update local state immediately
		update((b) => {
			b.capBreakers.specializationIds = next ? [next] : [];
		});
	}

	// Hover callout state
	let hoverBreakerEl: HTMLElement | undefined = $state(undefined);
	let hoverBreakerId = $state<string | null>(null);
	let hoverTimer: ReturnType<typeof setTimeout> | undefined;
	let hoverStyle = $state('');

	function onSpecMouseEnter(e: MouseEvent, breakerId: string) {
		clearTimeout(hoverTimer);
		hoverTimer = setTimeout(() => {
			const el = e.currentTarget as HTMLElement;
			const rect = el.getBoundingClientRect();
			hoverStyle = `position:fixed;top:${rect.bottom + 6}px;left:${rect.left}px;z-index:50;`;
			hoverBreakerId = breakerId;
		}, 300);
	}

	function onSpecMouseLeave() {
		clearTimeout(hoverTimer);
		hoverBreakerId = null;
	}

	function specShortLabel(label: string): string {
		return label.split(' ')[0]; // "Shooting specialization" → "Shooting"
	}

	function specAttrLabel(attributeId: string): string {
		return data.attributes.find((a) => a.id === attributeId)?.label ?? attributeId;
	}
</script>

<div class="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
	<div class="mx-auto max-w-7xl px-4 py-2">

		<!-- Row 1: dropdowns + spec breaker buttons + budget counters -->
		<div class="flex flex-wrap items-center gap-x-4 gap-y-2">

			<label class="flex items-center gap-2">
				<span class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Position</span>
				<select
					class="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-100"
					value={build.identity.position}
					onchange={(e) => setPosition((e.target as HTMLSelectElement).value as Position)}
				>
					{#each Object.keys(data.positions) as p}
						<option value={p}>{p}</option>
					{/each}
				</select>
			</label>

			<!-- Archetype dropdown -->
			<label class="flex items-center gap-2">
				<span class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Archetype</span>
				<select
					class="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-100"
					value={build.archetypeId}
					onchange={(e) => setArchetype((e.target as HTMLSelectElement).value)}
				>
						{#if selectedArchetype && !selectedArchetypeIsEligible}
							<option value={selectedArchetype.id}>{selectedArchetype.label} (current, not eligible)</option>
						{/if}
						{#each eligibleArchetypes as a}
							<option value={a.id}>{a.label}</option>
						{/each}
					</select>
				</label>

				{#if selectedArchetype && !selectedArchetypeIsEligible}
					<p class="text-[10px] text-amber-300">Current archetype is not eligible for your selected position and body measurements. Adjust your physicals or choose a different archetype.</p>
				{/if}
							{selectedSpecId === breaker.id
								? 'bg-indigo-600 text-white ring-1 ring-indigo-400/60'
								: 'bg-zinc-800 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-200'}"
						onclick={() => selectSpec(breaker.id)}
						onmouseenter={(e) => onSpecMouseEnter(e, breaker.id)}
						onmouseleave={onSpecMouseLeave}
					>
						{specShortLabel(breaker.label)}
						{#if selectedSpecId === breaker.id && build.capBreakers.specializationCount > 0}
							{@const pts = getCapBreakerPointsForBase(breaker.pointsByBase, build.attributes[breaker.attributeId] ?? 25) * build.capBreakers.specializationCount}
							{@const eff = getBreakerEfficiencyNote(breaker, build.attributes[breaker.attributeId] ?? 25)}
							<span class="ml-0.5 text-indigo-200">+{pts}</span>
							{#if eff}<span class="text-[8px] text-amber-300">⚠</span>{/if}
						{/if}
					</button>
				{/each}

				<!-- Spec cap breaker count with visible label -->
				<div class="ml-1 flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5">
					<span class="text-[9px] text-zinc-500">cap bkrs</span>
					<select
						class="bg-transparent text-xs text-zinc-300 focus:outline-none"
						value={build.capBreakers.specializationCount}
						onchange={(e) => setSpecializationCount(Number((e.target as HTMLSelectElement).value))}
					>
						{#each Array.from({ length: data.capBreakers.maxSpecializationBreakers + 1 }, (_, i) => i) as n}
							<option value={n}>{n}</option>
						{/each}
					</select>
				</div>
			</div>

			<!-- OVR estimate -->
			<div class="ml-auto text-right">
				<div class="text-[9px] uppercase tracking-widest text-zinc-600">OVR ~</div>
				<div class="text-2xl font-black tabular-nums leading-tight
					{ovr >= 90 ? 'text-amber-400' : ovr >= 80 ? 'text-indigo-300' : 'text-zinc-200'}">
					{ovr}
				</div>
			</div>
		</div>

		<!-- Row 2: body sliders with ± buttons + arrow key support -->
		<div class="mt-2 grid grid-cols-3 gap-3">

			<!-- Height -->
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<div class="rounded border border-zinc-700 px-2 py-1.5 text-xs outline-none focus-within:border-zinc-500"
				tabindex="0" role="group" aria-label="Height"
				onkeydown={(e) => {
					if (document.activeElement instanceof HTMLInputElement) return;
					if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); applyHeight(localHeight + 1); }
					else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); applyHeight(localHeight - 1); }
				}}>
				<span class="text-zinc-500">Height · <strong class="text-zinc-200">{formatFeetInches(localHeight)}</strong></span>
				<div class="mt-1 flex items-center gap-1">
					<!-- svelte-ignore a11y_mouse_events_have_key_events -->
					<button class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 select-none"
						onmousedown={() => startBodyRepeat(() => applyHeight(localHeight - 1))} onmouseup={stopBodyRepeat} onmouseleave={stopBodyRepeat}>−</button>
					<input type="range" class="min-w-0 flex-1" min={pos.heightInches.min} max={pos.heightInches.max}
						bind:value={localHeight}
						oninput={() => { clampWingspan(); update((b) => { b.body.heightInches = localHeight; b.body.wingspanInches = localWingspan; }); }} />
					<!-- svelte-ignore a11y_mouse_events_have_key_events -->
					<button class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 select-none"
						onmousedown={() => startBodyRepeat(() => applyHeight(localHeight + 1))} onmouseup={stopBodyRepeat} onmouseleave={stopBodyRepeat}>+</button>
				</div>
			</div>

			<!-- Weight -->
			{#if pos.weightLbs}
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<div class="rounded border border-zinc-700 px-2 py-1.5 text-xs outline-none focus-within:border-zinc-500"
					tabindex="0" role="group" aria-label="Weight"
					onkeydown={(e) => {
						if (document.activeElement instanceof HTMLInputElement) return;
						if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); applyWeight(localWeight + 1); }
						else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); applyWeight(localWeight - 1); }
					}}>
					<span class="text-zinc-500">Weight · <strong class="text-zinc-200">{localWeight} lbs</strong></span>
					<div class="mt-1 flex items-center gap-1">
						<!-- svelte-ignore a11y_mouse_events_have_key_events -->
						<button class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 select-none"
							onmousedown={() => startBodyRepeat(() => applyWeight(localWeight - 1))} onmouseup={stopBodyRepeat} onmouseleave={stopBodyRepeat}>−</button>
						<input type="range" class="min-w-0 flex-1" min={pos.weightLbs.min} max={pos.weightLbs.max}
							bind:value={localWeight}
							oninput={() => update((b) => (b.body.weightLbs = localWeight))} />
						<!-- svelte-ignore a11y_mouse_events_have_key_events -->
						<button class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 select-none"
							onmousedown={() => startBodyRepeat(() => applyWeight(localWeight + 1))} onmouseup={stopBodyRepeat} onmouseleave={stopBodyRepeat}>+</button>
					</div>
				</div>
			{/if}

			<!-- Wingspan -->
			{#if pos.wingspanInches}
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<div class="rounded border border-zinc-700 px-2 py-1.5 text-xs outline-none focus-within:border-zinc-500"
					tabindex="0" role="group" aria-label="Wingspan"
					onkeydown={(e) => {
						if (document.activeElement instanceof HTMLInputElement) return;
						if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); applyWingspan(localWingspan + 1); }
						else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); applyWingspan(localWingspan - 1); }
					}}>
					<span class="text-zinc-500">Wingspan · <strong class="text-zinc-200">{formatFeetInches(localWingspan)}</strong>
						<span class="text-[8px] text-zinc-600">({formatFeetInches(wsMin)}–{formatFeetInches(wsMax)})</span>
					</span>
					<div class="mt-1 flex items-center gap-1">
						<!-- svelte-ignore a11y_mouse_events_have_key_events -->
						<button class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 select-none"
							onmousedown={() => startBodyRepeat(() => applyWingspan(localWingspan - 1))} onmouseup={stopBodyRepeat} onmouseleave={stopBodyRepeat}>−</button>
						<input type="range" class="min-w-0 flex-1" min={wsMin} max={wsMax}
							bind:value={localWingspan}
							oninput={() => update((b) => (b.body.wingspanInches = localWingspan))} />
						<!-- svelte-ignore a11y_mouse_events_have_key_events -->
						<button class="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-800 text-[10px] text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 select-none"
							onmousedown={() => startBodyRepeat(() => applyWingspan(localWingspan + 1))} onmouseup={stopBodyRepeat} onmouseleave={stopBodyRepeat}>+</button>
					</div>
				</div>
			{/if}

		</div>

	</div>
</div>

<!-- Spec hover callout (portal-style, fixed position) -->
{#if hoverBreakerId}
	{@const breaker = data.capBreakers.specializationBreakers.find((b) => b.id === hoverBreakerId)}
	{#if breaker}
		<!-- svelte-ignore a11y_no_static_element_interactions a11y_mouse_events_have_key_events -->
		<div
			style={hoverStyle}
			class="w-52 rounded-lg border border-zinc-700 bg-zinc-900 p-3 shadow-xl shadow-black/60"
			onmouseenter={() => clearTimeout(hoverTimer)}
			onmouseleave={onSpecMouseLeave}
		>
			<p class="text-xs font-bold text-zinc-100">{breaker.label}</p>
			<p class="mt-1 text-[10px] text-zinc-200">
				Boosts: <span class="text-zinc-200">{specAttrLabel(breaker.attributeId)}</span>
			</p>
			<div class="mt-2 space-y-0.5">
				{#each breaker.pointsByBase as row, i}
					{@const current = (build.attributes[breaker.attributeId] ?? 25) <= row.maxBase
						&& (i === 0 || (build.attributes[breaker.attributeId] ?? 25) > breaker.pointsByBase[i - 1].maxBase)}
					<p class="text-[10px] {current ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}">
						Base ≤ {row.maxBase} → <span class="font-bold">+{row.points} pts</span>
						{#if current}<span class="text-[9px]">← current</span>{/if}
					</p>
				{/each}
			</div>
			<p class="mt-2 text-[9px] text-zinc-600">Unlocked at specialization goals 6 & 8 · max {data.capBreakers.maxSpecializationBreakers}</p>
		</div>
	{/if}
{/if}
