import { gameData } from './gameData';
import { normalizeBuild } from './migrateBuild';
import type { Build } from './types';

export function encodeBuild(build: Build): string {
	const bytes = new TextEncoder().encode(JSON.stringify(build));
	let binary = '';
	for (const b of bytes) binary += String.fromCharCode(b);
	return btoa(binary);
}

export function decodeBuild(payload: string): Build | null {
	try {
		const binary = atob(payload);
		const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
		const json = new TextDecoder().decode(bytes);
		return normalizeBuild(JSON.parse(json) as Build, gameData);
	} catch {
		return null;
	}
}

