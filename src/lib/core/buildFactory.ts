import { nanoid } from 'nanoid';
import type { Build, GameData, Position } from './types';

export function createDefaultBuild(data: GameData, position: Position = 'PG'): Build {
	const archetype = data.archetypes[0];
	const now = new Date().toISOString();
	const heightRange = data.positions[position].heightInches;
	const heightInches = Math.round((heightRange.min + heightRange.max) / 2);

	return {
		id: nanoid(),
		meta: {
			name: 'New build',
			createdAt: now,
			updatedAt: now,
			gamePatch: data.patchId
		},
		identity: { position },
		body: {
			heightInches,
			weightLbs: 200,
			wingspanInches: heightInches + 4
		},
		archetypeId: archetype.id,
		attributes: { ...archetype.defaultAttributes },
		capBreakers: {
			specializationCount: 0,
			specializationIds: [],
			attributeBreakerIds: []
		},
		appearance: {
			presetId: data.appearancePresets[0]?.id ?? 'preset-1',
			skinToneId: data.skinTones[0]?.id ?? 'skin-1',
			hairId: data.hair[0]?.id ?? 'hair-1'
		}
	};
}

