import type { ArchetypeCapBreakerRecommendations, ArchetypeDefinition, ArchetypePhysicalConstraints, Build, Position } from './types';

export function evaluateMaxWingspan(maxWingspan: number | string | undefined, height: number): number | undefined {
	if (maxWingspan === undefined || maxWingspan === null) return undefined;
	if (typeof maxWingspan === 'number') return maxWingspan;
	const normalized = String(maxWingspan).trim();
	if (/^\d+$/.test(normalized)) return Number(normalized);
	const match = normalized.match(/height\s*([+-])\s*(\d+)/i);
	if (match) {
		const sign = match[1];
		const offset = Number(match[2]);
		return height + (sign === '+' ? offset : -offset);
	}
	return undefined;
}

export function isArchetypeEligible(archetype: ArchetypeDefinition, build: Build): boolean {
	if (archetype.eligiblePositions && archetype.eligiblePositions.length > 0) {
		if (!archetype.eligiblePositions.includes(build.identity.position)) return false;
	}

	const constraints = archetype.physicalConstraints;
	if (!constraints) return true;

	const height = build.body.heightInches;
	if (constraints.minHeightInches !== undefined && height < constraints.minHeightInches) return false;
	if (constraints.maxHeightInches !== undefined && height > constraints.maxHeightInches) return false;

	const weight = build.body.weightLbs;
	if (constraints.minWeightLbs !== undefined && weight < constraints.minWeightLbs) return false;
	if (constraints.maxWeightLbs !== undefined && weight > constraints.maxWeightLbs) return false;

	const wingspan = build.body.wingspanInches;
	if (constraints.minWingspanInches !== undefined && wingspan < constraints.minWingspanInches) return false;
	if (constraints.maxWingspanInches !== undefined) {
		const maxWingspan = evaluateMaxWingspan(constraints.maxWingspanInches, height);
		if (maxWingspan !== undefined && wingspan > maxWingspan) return false;
	}

	return true;
}

export function normalizeCapBreakerRecommendations(raw: unknown): ArchetypeCapBreakerRecommendations | undefined {
	if (!raw || typeof raw !== 'object') return undefined;
	const obj = raw as Record<string, unknown>;
	const targetAttributes = Array.isArray(obj.target_attributes)
		? obj.target_attributes.filter((item) => typeof item === 'string') as string[]
		: [];
	if (targetAttributes.length === 0 || typeof obj.allocation_points !== 'number' || typeof obj.rationale !== 'string') {
		return undefined;
	}
	return {
		targetAttributes,
		allocationPoints: obj.allocation_points,
		rationale: obj.rationale
	};
}
