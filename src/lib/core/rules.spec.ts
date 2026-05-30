import { describe, expect, it } from 'vitest';
import { gameData } from './gameData';
import { createDefaultBuild } from './buildFactory';
import {
	getAttributeCap,
	getCapBreakerPointsForBase,
	getPotentialBadges,
	getPotentialBadgeTier,
	validateBuild
} from './rules';

describe('validateBuild', () => {
	it('flags height outside position range', () => {
		const build = createDefaultBuild(gameData, 'PG');
		build.body.heightInches = gameData.positions.PG.heightInches.max + 1;
		const issues = validateBuild(gameData, build);
		expect(issues.some((i) => i.type === 'invalid_height_for_position')).toBe(true);
	});

	it('flags attribute over cap', () => {
		const build = createDefaultBuild(gameData, 'PG');
		const attr = gameData.attributes[0];
		build.attributes[attr.id] = 999;
		const issues = validateBuild(gameData, build);
		expect(issues.some((i) => i.type === 'attribute_over_cap')).toBe(true);
	});
});

describe('cap breaker rules', () => {
	it('returns fewer points at higher base levels', () => {
		expect(getCapBreakerPointsForBase([{ maxBase: 70, points: 5 }, { maxBase: 99, points: 1 }], 65)).toBe(5);
		expect(getCapBreakerPointsForBase([{ maxBase: 70, points: 5 }, { maxBase: 99, points: 1 }], 90)).toBe(1);
	});

	it('increases attribute cap when cap breaker is applied', () => {
		const build = createDefaultBuild(gameData, 'PG');
		const before = getAttributeCap(gameData, build, 'speed');
		build.capBreakers.attributeBreakerIds = ['cb-speed'];
		const after = getAttributeCap(gameData, build, 'speed');
		expect(after).toBeGreaterThan(before);
	});
});

describe('badge tier logic', () => {
	it('returns null when requirements are not met', () => {
		const build = createDefaultBuild(gameData, 'PG');
		build.attributes.threePt = 25;
		const badge = gameData.badges.find((b) => b.id === 'limitless-range')!;
		expect(getPotentialBadgeTier(gameData, build, badge)).toBeNull();
	});

	it('returns bronze when bronze threshold is met', () => {
		const build = createDefaultBuild(gameData, 'PG');
		build.attributes.threePt = 85;
		const badge = gameData.badges.find((b) => b.id === 'limitless-range')!;
		expect(getPotentialBadgeTier(gameData, build, badge)).toBe('bronze');
	});

	it('returns higher tier when higher threshold is met', () => {
		const build = createDefaultBuild(gameData, 'PG');
		build.attributes.threePt = 97;
		const badge = gameData.badges.find((b) => b.id === 'limitless-range')!;
		expect(getPotentialBadgeTier(gameData, build, badge)).toBe('legend');
	});

	it('OR badges unlock with either attribute', () => {
		const build = createDefaultBuild(gameData, 'PG');
		build.attributes.midRange = 25;
		build.attributes.threePt = 90;
		const badge = gameData.badges.find((b) => b.id === 'deadeye')!;
		expect(getPotentialBadgeTier(gameData, build, badge)).not.toBeNull();
	});

	it('lists potential badges', () => {
		const build = createDefaultBuild(gameData, 'SG');
		build.attributes.threePt = 94;
		build.attributes.midRange = 94;
		const potential = getPotentialBadges(gameData, build);
		expect(potential.some((p) => p.badge.id === 'limitless-range')).toBe(true);
		expect(potential.some((p) => p.badge.id === 'deadeye')).toBe(true);
	});
});
