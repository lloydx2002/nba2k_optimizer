import { browser } from '$app/environment';
import { gameData } from '$lib/core/gameData';
import { createDefaultBuild } from '$lib/core/buildFactory';
import { normalizeBuild } from '$lib/core/migrateBuild';
import type { Build, Position } from '$lib/core/types';

const STORAGE_KEY = 'nba2k.builds.v1';

function loadInitial(): Build[] {
	if (!browser) return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as Build[];
		if (!Array.isArray(parsed)) return [];
		return parsed.map((b) => normalizeBuild(b, gameData));
	} catch {
		return [];
	}
}

// Never reassigned — only mutated in place so Svelte 5 allows the export
export const builds = $state<Build[]>(loadInitial());

if (browser) {
	$effect.root(() => {
		$effect(() => {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(builds));
		});
	});
}

export function createBuild(position: Position = 'PG'): Build {
	const build = createDefaultBuild(gameData, position);
	builds.unshift(build);
	if (builds.length > 10) builds.splice(10);
	return build;
}

export function upsertBuild(build: Build) {
	const normalized = normalizeBuild(build, gameData);
	const idx = builds.findIndex((b) => b.id === normalized.id);
	if (idx === -1) {
		builds.unshift(normalized);
	} else {
		builds[idx] = normalized;
	}
}

export function addBuild(build: Build): Build {
	builds.unshift(build);
	if (builds.length > 10) builds.splice(10);
	return build;
}

export function deleteBuild(id: string) {
	const idx = builds.findIndex((b) => b.id === id);
	if (idx !== -1) builds.splice(idx, 1);
}
