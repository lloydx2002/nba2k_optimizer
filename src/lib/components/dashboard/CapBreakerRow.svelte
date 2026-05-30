<script lang="ts">
	import type { Build, CapBreakerRow as CapBreakerRowData, GameData } from '$lib/core/types';
	import { getBreakerEfficiencyNote, getCapBreakerPointsForBase } from '$lib/core/rules';

	interface Props {
		breaker: CapBreakerRowData;
		kind: 'attribute' | 'specialization';
		build: Build;
		data: GameData;
		update: (mutator: (draft: Build) => void) => void;
	}

	let { breaker, kind, build, data, update }: Props = $props();

	const currentBase = $derived(build.attributes[breaker.attributeId] ?? 25);
	const points = $derived(getCapBreakerPointsForBase(breaker.pointsByBase, currentBase));
	const effNote = $derived(getBreakerEfficiencyNote(breaker, currentBase));

	const isEquipped = $derived(
		kind === 'attribute'
			? build.capBreakers.attributeBreakerIds.includes(breaker.id)
			: build.capBreakers.specializationIds.includes(breaker.id)
	);

	const canEquip = $derived(
		isEquipped ||
		kind === 'attribute' ||
		build.capBreakers.specializationIds.length < build.capBreakers.specializationCount
	);

	function toggle() {
		if (kind === 'attribute') {
			update((b) => {
				if (b.capBreakers.attributeBreakerIds.includes(breaker.id))
					b.capBreakers.attributeBreakerIds = b.capBreakers.attributeBreakerIds.filter((id) => id !== breaker.id);
				else
					b.capBreakers.attributeBreakerIds = [...b.capBreakers.attributeBreakerIds, breaker.id];
			});
		} else {
			update((b) => {
				if (b.capBreakers.specializationIds.includes(breaker.id))
					b.capBreakers.specializationIds = b.capBreakers.specializationIds.filter((id) => id !== breaker.id);
				else if (b.capBreakers.specializationIds.length < b.capBreakers.specializationCount)
					b.capBreakers.specializationIds = [...b.capBreakers.specializationIds, breaker.id];
			});
		}
	}
</script>

<div class="flex items-start gap-1.5 rounded px-1.5 py-1 text-[10px]
	{isEquipped ? 'bg-emerald-950/60 ring-1 ring-emerald-800/50' : 'bg-zinc-800/50'}">
	<input
		type="checkbox"
		class="mt-0.5 shrink-0 cursor-pointer accent-indigo-500"
		checked={isEquipped}
		disabled={!canEquip}
		onchange={toggle}
	/>
	<div class="min-w-0 flex-1">
		<div class="flex items-center justify-between gap-1">
			<span class="truncate text-zinc-200">{breaker.label}</span>
			<span class="shrink-0 font-bold text-emerald-400">+{points}</span>
		</div>
		{#if effNote}
			<p class="text-[9px] text-amber-500">Best &lt;{effNote.bestBelow} → +{effNote.bestPoints}</p>
		{/if}
		{#if kind === 'specialization' && !isEquipped}
			<p class="text-[9px] text-zinc-600">{build.capBreakers.specializationIds.length}/{build.capBreakers.specializationCount} used</p>
		{/if}
	</div>
</div>
