import type { AttributeId, BadgeDefinition, BadgeTier, Build, BuildValidationIssue, CapBreakerRow, GameData } from './types';

function getIdealHeight(data: GameData, build: Build): number {
	const pos = data.positions[build.identity.position];
	return pos.heightInches.ideal ?? Math.round((pos.heightInches.min + pos.heightInches.max) / 2);
}

export function getBodyCapModifier(data: GameData, build: Build, attributeId: AttributeId): number {
	const delta = build.body.heightInches - getIdealHeight(data, build);
	const rule = data.bodyRules.heightPenalties[attributeId];
	if (!rule || delta <= 0) return 0;
	return Math.floor(delta * rule.perInchAboveIdeal);
}

export function getCapBreakerBonus(data: GameData, build: Build, attributeId: AttributeId): number {
	let bonus = 0;
	for (const breakerId of build.capBreakers.attributeBreakerIds) {
		const breaker = data.capBreakers.attributeBreakers.find((b) => b.id === breakerId);
		if (!breaker || breaker.attributeId !== attributeId) continue;
		bonus += getCapBreakerPointsForBase(breaker.pointsByBase, build.attributes[attributeId] ?? 25);
	}
	// Spec breaker: one specialization chosen, applied specializationCount times (0–2)
	const specId = build.capBreakers.specializationIds[0];
	if (specId && build.capBreakers.specializationCount > 0) {
		const breaker = data.capBreakers.specializationBreakers.find((b) => b.id === specId);
		if (breaker && breaker.attributeId === attributeId) {
			const base = build.attributes[attributeId] ?? 25;
			for (let i = 0; i < build.capBreakers.specializationCount; i++) {
				bonus += getCapBreakerPointsForBase(breaker.pointsByBase, base);
			}
		}
	}
	return bonus;
}

export function getCapBreakerPointsForBase(
	pointsByBase: Array<{ maxBase: number; points: number }>,
	baseValue: number
): number {
	for (const row of pointsByBase) {
		if (baseValue <= row.maxBase) return row.points;
	}
	return pointsByBase[pointsByBase.length - 1]?.points ?? 0;
}

/** Wingspan vs. player height drives reach-related caps. +ve = long wingspan bonus, -ve = short wingspan penalty. */
export function getWingspanCapModifier(data: GameData, build: Build, attributeId: AttributeId): number {
	const rule = data.bodyRules.wingspanModifiers?.[attributeId];
	if (!rule) return 0;
	const delta = build.body.wingspanInches - build.body.heightInches;
	if (delta > 0) return Math.floor(delta * (rule.perInchAboveHeight ?? 0));
	if (delta < 0) return -Math.floor(Math.abs(delta) * (rule.perInchBelowHeight ?? 0));
	return 0;
}

export function getAttributeCap(data: GameData, build: Build, attributeId: AttributeId): number {
	const attribute = data.attributes.find((a) => a.id === attributeId);
	// Base cap comes from position + body measurements, not archetype
	const posCap = data.positionCaps[build.identity.position][attributeId] ?? attribute?.max ?? 99;
	const bodyPenalty = getBodyCapModifier(data, build, attributeId);
	const wingspanMod = getWingspanCapModifier(data, build, attributeId);
	const breakerBonus = getCapBreakerBonus(data, build, attributeId);
	return Math.max(attribute?.min ?? 25, posCap - bodyPenalty + wingspanMod + breakerBonus);
}

// ─── Badge tier logic (per-badge thresholds) ─────────────────────────────────

function meetsTierRequirements(
	build: Build,
	reqs: Partial<Record<AttributeId, number>>,
	logic: 'AND' | 'OR' = 'AND'
): boolean {
	const entries = Object.entries(reqs).filter(([, v]) => v !== undefined) as Array<[AttributeId, number]>;
	if (entries.length === 0) return true;
	if (logic === 'OR') return entries.some(([id, min]) => (build.attributes[id] ?? 0) >= min);
	return entries.every(([id, min]) => (build.attributes[id] ?? 0) >= min);
}

export function badgeMeetsHeightRequirement(build: Build, badge: BadgeDefinition): boolean {
	if (badge.heightMin !== undefined && build.body.heightInches < badge.heightMin) return false;
	if (badge.heightMax !== undefined && build.body.heightInches > badge.heightMax) return false;
	return true;
}

export function getPotentialBadgeTier(data: GameData, build: Build, badge: BadgeDefinition): BadgeTier | null {
	if (!badgeMeetsHeightRequirement(build, badge)) return null;
	const logic = badge.requirementLogic ?? 'AND';
	const tierOrder: BadgeTier[] = ['legend', 'hof', 'gold', 'silver', 'bronze'];
	for (const tier of tierOrder) {
		const reqs = badge.tiers[tier];
		if (reqs && meetsTierRequirements(build, reqs, logic)) return tier;
	}
	return null;
}

export function getPotentialBadges(data: GameData, build: Build) {
	return data.badges
		.map((badge) => ({ badge, tier: getPotentialBadgeTier(data, build, badge) }))
		.filter((x) => x.tier !== null) as Array<{ badge: BadgeDefinition; tier: BadgeTier }>;
}

// ─── Attribute spend / OVR estimate ──────────────────────────────────────────

/** Total attribute points raised above their minimums — useful as an allocation gauge. */
export function getAttributePointsSpent(data: GameData, build: Build): number {
	return data.attributes.reduce((sum, attr) => {
		return sum + Math.max(0, (build.attributes[attr.id] ?? attr.min) - attr.min);
	}, 0);
}

/**
 * Position-weighted OVR estimate using community-sourced attribute weights.
 * Labeled as approximate in the UI — not an official 2K formula.
 */
export function estimateOvr(data: GameData, build: Build): number {
	const weights = data.ovrWeights[build.identity.position];
	const FALLBACK_WEIGHT = 0.005;
	let weightedSum = 0;
	let totalWeight = 0;
	for (const attr of data.attributes) {
		const w = weights[attr.id] ?? FALLBACK_WEIGHT;
		weightedSum += (build.attributes[attr.id] ?? attr.min) * w;
		totalWeight += w;
	}
	return Math.round(weightedSum / totalWeight);
}

// ─── Slider threshold ticks ──────────────────────────────────────────────────

export interface SliderThreshold {
	value: number;
	kind: 'badge-unlock' | 'badge-tier' | 'breaker-tier';
	label: string;
}

export function getSliderThresholds(data: GameData, build: Build, attributeId: AttributeId): SliderThreshold[] {
	const cap = getAttributeCap(data, build, attributeId);
	const attr = data.attributes.find((a) => a.id === attributeId);
	if (!attr) return [];

	const seen = new Set<string>();
	const result: SliderThreshold[] = [];

	function add(t: SliderThreshold) {
		const key = `${t.value}|${t.kind}|${t.label}`;
		if (!seen.has(key) && t.value > attr!.min && t.value <= cap) {
			seen.add(key);
			result.push(t);
		}
	}

	const tierOrder: BadgeTier[] = ['bronze', 'silver', 'gold', 'hof', 'legend'];

	for (const badge of data.badges) {
		for (const tier of tierOrder) {
			const req = badge.tiers[tier]?.[attributeId];
			if (req !== undefined) {
				add({
					value: req,
					kind: tier === 'bronze' ? 'badge-unlock' : 'badge-tier',
					label: `${badge.label} (${tier})`
				});
			}
		}
	}

	const allBreakers = [
		...data.capBreakers.attributeBreakers,
		...data.capBreakers.specializationBreakers
	];
	for (const breaker of allBreakers) {
		if (breaker.attributeId !== attributeId) continue;
		for (const row of breaker.pointsByBase) {
			add({ value: row.maxBase, kind: 'breaker-tier', label: `${breaker.label}: ≤${row.maxBase} = +${row.points}pts` });
		}
	}

	return result.sort((a, b) => a.value - b.value);
}

// ─── Distance to next badge tier (for a specific attribute column) ────────────

export function getDistanceToNextBadgeTier(
	data: GameData,
	build: Build,
	badge: BadgeDefinition,
	attributeId: AttributeId
): { points: number; tier: BadgeTier } | null {
	const currentValue = build.attributes[attributeId] ?? 25;
	const currentTier = getPotentialBadgeTier(data, build, badge);
	const tierOrder: BadgeTier[] = ['bronze', 'silver', 'gold', 'hof', 'legend'];
	const currentIdx = currentTier !== null ? tierOrder.indexOf(currentTier) : -1;

	if (currentIdx >= tierOrder.length - 1) return null;

	for (let i = currentIdx + 1; i < tierOrder.length; i++) {
		const nextTier = tierOrder[i];
		const req = badge.tiers[nextTier]?.[attributeId];
		if (req !== undefined && currentValue < req) {
			return { points: req - currentValue, tier: nextTier };
		}
	}
	return null;
}

// ─── Max potential badge tier (simulate attr at cap) ─────────────────────────

export function getMaxPotentialBadgeTier(
	data: GameData,
	build: Build,
	badge: BadgeDefinition,
	attributeId: AttributeId
): BadgeTier | null {
	const cap = getAttributeCap(data, build, attributeId);
	const simBuild = { ...build, attributes: { ...build.attributes, [attributeId]: cap } };
	return getPotentialBadgeTier(data, simBuild, badge);
}

// ─── Cap-breaker efficiency ───────────────────────────────────────────────────

export function getBreakerEfficiencyNote(
	breaker: CapBreakerRow,
	currentBase: number
): { currentPoints: number; bestPoints: number; bestBelow: number } | null {
	if (breaker.pointsByBase.length === 0) return null;
	const currentPoints = getCapBreakerPointsForBase(breaker.pointsByBase, currentBase);
	const bestPoints = breaker.pointsByBase[0].points;
	if (currentPoints === bestPoints) return null;
	return { currentPoints, bestPoints, bestBelow: breaker.pointsByBase[0].maxBase };
}

// ─── Validation ───────────────────────────────────────────────────────────────

export function validateBuild(data: GameData, build: Build): BuildValidationIssue[] {
	const issues: BuildValidationIssue[] = [];
	const pos = data.positions[build.identity.position];

	if (build.body.heightInches < pos.heightInches.min || build.body.heightInches > pos.heightInches.max) {
		issues.push({ type: 'invalid_height_for_position', message: `${build.identity.position} height must be between ${pos.heightInches.min}" and ${pos.heightInches.max}".` });
	}
	if (pos.weightLbs && (build.body.weightLbs < pos.weightLbs.min || build.body.weightLbs > pos.weightLbs.max)) {
		issues.push({ type: 'invalid_weight_for_position', message: `${build.identity.position} weight must be between ${pos.weightLbs.min}–${pos.weightLbs.max} lbs.` });
	}
	if (pos.wingspanInches && (build.body.wingspanInches < pos.wingspanInches.min || build.body.wingspanInches > pos.wingspanInches.max)) {
		issues.push({ type: 'invalid_wingspan_for_position', message: `${build.identity.position} wingspan must be between ${pos.wingspanInches.min}" and ${pos.wingspanInches.max}".` });
	}
	for (const attr of data.attributes) {
		const cap = getAttributeCap(data, build, attr.id);
		if ((build.attributes[attr.id] ?? attr.min) > cap) {
			issues.push({ type: 'attribute_over_cap', attributeId: attr.id, message: `${attr.label} cannot exceed ${cap} for this build.` });
		}
	}
	if (build.capBreakers.specializationIds.length > build.capBreakers.specializationCount) {
		issues.push({ type: 'specialization_cap_breaker_overflow', message: 'Too many specialization cap breakers selected.' });
	}
	if (build.capBreakers.specializationCount > data.capBreakers.maxSpecializationBreakers) {
		issues.push({ type: 'specialization_cap_breaker_overflow', message: `Specialization cap breakers exceed max (${data.capBreakers.maxSpecializationBreakers}).` });
	}
	return issues;
}
