/** Format total inches as feet and inches, e.g. 83 -> 6'11" */
export function formatFeetInches(totalInches: number): string {
	const feet = Math.floor(totalInches / 12);
	const inches = totalInches % 12;
	return `${feet}'${inches}"`;
}
