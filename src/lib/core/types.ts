export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

export type AttributeId = string;

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'hof' | 'legend';

export type BadgeCategory = 'finishing' | 'shooting' | 'playmaking' | 'defense' | 'rebounding' | 'general';

export type RequirementLogic = 'AND' | 'OR';

export interface PositionBodyRange {
	heightInches: { min: number; max: number; ideal?: number };
	weightLbs?: { min: number; max: number };
	wingspanInches?: { min: number; max: number };
}

export interface CapBreakerRow {
	id: string;
	label: string;
	attributeId: AttributeId;
	pointsByBase: Array<{ maxBase: number; points: number }>;
}

export interface ArchetypePhysicalConstraints {
	minHeightInches?: number;
	maxHeightInches?: number;
	minWeightLbs?: number;
	maxWeightLbs?: number;
	minWingspanInches?: number;
	maxWingspanInches?: number | string;
}

export interface ArchetypeCapBreakerRecommendations {
	targetAttributes: AttributeId[];
	allocationPoints: number;
	rationale: string;
}

export interface ArchetypeDefinition {
	id: string;
	label: string;
	defaultAttributes: Record<AttributeId, number>;
	caps: Record<AttributeId, number>;
	eligiblePositions?: Position[];
	physicalConstraints?: ArchetypePhysicalConstraints;
	capBreakerRecommendations?: ArchetypeCapBreakerRecommendations;
}

/** A badge definition with per-tier attribute requirements. */
export interface BadgeDefinition {
	id: string;
	label: string;
	description: string;
	category: BadgeCategory;
	/** Minimum player height in inches to access this badge (optional). */
	heightMin?: number;
	/** Maximum player height in inches to access this badge (optional). */
	heightMax?: number;
	/** AND = all listed attributes must meet each tier's threshold. OR = any one attribute is enough. Default AND. */
	requirementLogic?: RequirementLogic;
	/** Per-tier attribute requirements. Bronze = minimum to unlock the badge. */
	tiers: Partial<Record<BadgeTier, Partial<Record<AttributeId, number>>>>;
}

export interface WingspanModifierRule {
	/** Bonus cap pts per inch of wingspan above player height. */
	perInchAboveHeight?: number;
	/** Penalty cap pts per inch of wingspan below player height. */
	perInchBelowHeight?: number;
}

export interface GameData {
	patchId: string;
	label: string;
	/** Position-specific attribute weights used to estimate OVR (community-sourced approximation). */
	ovrWeights: Record<Position, Partial<Record<AttributeId, number>>>;
	/**
	 * Maximum achievable cap per attribute for each position at ideal height.
	 * Height/wingspan penalties are applied on top of these by the rules engine.
	 * Archetype only provides default attribute starting values — it does NOT drive caps.
	 */
	positionCaps: Record<Position, Record<AttributeId, number>>;
	positions: Record<Position, PositionBodyRange>;
	archetypes: ArchetypeDefinition[];
	attributes: Array<{ id: AttributeId; label: string; min: number; max: number; category: string }>;
	badges: BadgeDefinition[];
	bodyRules: {
		heightPenalties: Partial<Record<AttributeId, { perInchAboveIdeal: number }>>;
		wingspanModifiers?: Partial<Record<AttributeId, WingspanModifierRule>>;
	};
	capBreakers: {
		maxSpecializationBreakers: number;
		specializationBreakers: CapBreakerRow[];
		attributeBreakers: CapBreakerRow[];
	};
	appearancePresets: Array<{ id: string; label: string }>;
	skinTones: Array<{ id: string; label: string }>;
	hair: Array<{ id: string; label: string }>;
}

export interface BuildCapBreakers {
	specializationCount: number;
	specializationIds: string[];
	attributeBreakerIds: string[];
}

export interface Build {
	id: string;
	meta: {
		name: string;
		createdAt: string;
		updatedAt: string;
		gamePatch: string;
		/** Incremented when the app's data model changes in a way that requires attribute reset. */
		schemaVersion?: number;
	};
	identity: {
		position: Position;
	};
	body: {
		heightInches: number;
		weightLbs: number;
		wingspanInches: number;
	};
	archetypeId: string;
	attributes: Record<AttributeId, number>;
	capBreakers: BuildCapBreakers;
	appearance: {
		presetId: string;
		skinToneId: string;
		hairId: string;
	};
}

export type BuildValidationIssue =
	| { type: 'invalid_height_for_position'; message: string }
	| { type: 'invalid_weight_for_position'; message: string }
	| { type: 'invalid_wingspan_for_position'; message: string }
	| { type: 'attribute_over_cap'; attributeId: AttributeId; message: string }
	| { type: 'specialization_cap_breaker_overflow'; message: string };
