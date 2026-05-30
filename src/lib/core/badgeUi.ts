import type { BadgeTier } from './types';

export const BADGE_TIER_COLORS: Record<BadgeTier, string> = {
	bronze: '#e8874a',
	silver: '#c8cce0',
	gold: '#ffd700',
	hof: '#c084fc',
	legend: '#c9082a'
};

export const BADGE_TIER_LABELS: Record<BadgeTier, string> = {
	bronze: 'Bronze',
	silver: 'Silver',
	gold: 'Gold',
	hof: 'HOF',
	legend: 'Legend'
};
