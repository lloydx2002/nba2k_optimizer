<script lang="ts">
	import { goto } from '$app/navigation';
	import { builds, createBuild, deleteBuild } from '$lib/stores/buildStore.svelte';

	function onNewBuild() {
		const b = createBuild();
		goto(`/creator/${b.id}`);
	}
</script>

<main class="mx-auto max-w-2xl p-6">
	<header class="flex items-center justify-between gap-3 border-b border-zinc-800 pb-5">
		<div>
			<h1 class="text-2xl font-bold tracking-tight text-zinc-50">Build Lab</h1>
			<p class="mt-0.5 text-sm text-zinc-500">2K26 cap-breaker optimizer · Unofficial fan tool</p>
		</div>
		<button
			class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 active:bg-indigo-700"
			onclick={onNewBuild}
		>
			New build
		</button>
	</header>

	<section class="mt-5">
		{#if builds.length === 0}
			<p class="text-sm text-zinc-500">No builds yet. Create one to get started.</p>
		{:else}
			<ul class="space-y-2">
				{#each builds as b (b.id)}
					<li
						class="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 p-3"
					>
						<div>
							<div class="font-semibold text-zinc-100">{b.meta.name}</div>
							<div class="mt-0.5 text-xs text-zinc-500">
								{b.identity.position} · {b.body.heightInches}" · {b.archetypeId}
							</div>
						</div>
						<div class="flex items-center gap-2">
							<a
								class="rounded border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:border-zinc-500 hover:text-zinc-100"
								href={`/creator/${b.id}`}
							>
								Edit
							</a>
							<button
								class="rounded border border-zinc-800 px-3 py-1.5 text-sm text-zinc-600 hover:border-red-900 hover:text-red-400"
								onclick={() => deleteBuild(b.id)}
							>
								Delete
							</button>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>
