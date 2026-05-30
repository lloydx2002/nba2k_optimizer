import { getAttributeCap } from './rules';
import type { Build, GameData } from './types';

/**
 * Bump this only for structural changes that would crash the app on old builds
 * (e.g. removed/renamed fields, completely new required data shape).
 * Attribute resets are NOT needed here — the cap clamp below handles out-of-range
 * values automatically regardless of model changes.
 */
export const CURRENT_SCHEMA_VERSION = 2;

const defaultCapBreakers = () => ({
	specializationCount: 0,
	specializationIds: [] as string[],
	attributeBreakerIds: [] as string[]
});

export function normalizeBuild(raw: Build, data: GameData): Build {
	const archetypeId = raw.archetypeId ?? data.archetypes[0]?.id ?? 'floor-general';
	const archetype = data.archetypes.find((a) => a.id === archetypeId) ?? data.archetypes[0];

	const { badges: _badges, ...rest } = raw as Build & { badges?: unknown };
	void _badges;

	// Archetype defaults fill in any attributes that don't exist in the stored build.
	// Stored values always win — if they're above the new cap, the clamp below fixes them.
	// This preserves the user's work across model changes.
	const attributes: Record<string, number> = {
		...archetype.defaultAttributes,
		...rest.attributes
	};

	const base: Build = {
		...rest,
		archetypeId,
		attributes,
		meta: { ...rest.meta, schemaVersion: CURRENT_SCHEMA_VERSION },
		capBreakers: {
			...defaultCapBreakers(),
			...(rest.capBreakers ?? {})
		},
		appearance: rest.appearance ?? {
			presetId: data.appearancePresets[0]?.id ?? 'preset-1',
			skinToneId: data.skinTones[0]?.id ?? 'skin-1',
			hairId: data.hair[0]?.id ?? 'hair-1'
		}
	};

	// Clamp every attribute to [min, effectiveCap] — silent enforcement, no messages
	for (const attr of data.attributes) {
		const current = base.attributes[attr.id] ?? attr.min;
		const cap = getAttributeCap(data, base, attr.id);
		base.attributes[attr.id] = Math.max(attr.min, Math.min(current, cap));
	}

	return base;
}
