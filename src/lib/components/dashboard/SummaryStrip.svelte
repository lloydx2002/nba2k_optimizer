<script lang="ts">
	import type { Build, GameData } from '$lib/core/types';
	import { formatFeetInches } from '$lib/core/units';

	interface Props {
		build: Build;
		data: GameData;
		ovr: number;
		onCopyShare: () => Promise<void>;
		update: (mutator: (draft: Build) => void) => void;
	}

	let { build, data, ovr, onCopyShare, update }: Props = $props();

	const spec = $derived(data.archetypes.find((a) => a.id === build.archetypeId));
</script>

<div class="sticky bottom-0 z-20 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur">
	<div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">

		<input
			class="rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold text-zinc-100
				hover:border-zinc-700 focus:border-zinc-600 focus:outline-none"
			value={build.meta.name}
			oninput={(e) => update((b) => (b.meta.name = (e.target as HTMLInputElement).value))}
		/>

		<span class="text-zinc-700">·</span>
		<span class="hidden text-xs text-zinc-500 sm:inline">
			{build.identity.position} · {formatFeetInches(build.body.heightInches)} · {build.body.weightLbs} lbs · {spec?.label ?? build.archetypeId}
		</span>

		<span class="text-zinc-700">·</span>
		<span class="text-xs font-semibold {ovr >= 90 ? 'text-amber-400' : ovr >= 80 ? 'text-indigo-300' : 'text-zinc-200'}">OVR ~{ovr}</span>

		<div class="ml-auto">
			<button
				class="rounded border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-500 hover:text-zinc-100"
				onclick={onCopyShare}
			>
				Copy share link
			</button>
		</div>

	</div>
</div>
