import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const pkgPath = path.join(projectRoot, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const MIN_AGE_DAYS = 14;
const cutoffMs = Date.now() - MIN_AGE_DAYS * 24 * 60 * 60 * 1000;
const STRICT_PACKAGE_MODIFIED = process.env.DEP_AGE_STRICT_MODIFIED === '1';

/** @type {Record<string, string>} */
const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };

function isExactVersion(v) {
	return typeof v === 'string' && /^\d+\.\d+\.\d+(-.+)?$/.test(v);
}

/** @returns {{ published: string; modified: string }} */
function getTime(name, version) {
	const raw = execSync(`npm view ${name}@${version} time --json`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
	const time = JSON.parse(raw);
	return { published: time[version] ?? time.modified, modified: time.modified };
}

const failures = [];

for (const [name, version] of Object.entries(deps)) {
	if (!isExactVersion(version)) {
		failures.push(
			`${name}@${version} is not an exact version. Pin exact versions to enforce the ${MIN_AGE_DAYS}-day rule.`
		);
		continue;
	}

	let published;
	let modified;
	try {
		({ published, modified } = getTime(name, version));
	} catch (e) {
		failures.push(`${name}@${version} could not be checked (npm view failed).`);
		continue;
	}

	const publishedMs = Date.parse(published);
	if (!Number.isFinite(publishedMs)) {
		failures.push(`${name}@${version} has an unreadable publish timestamp: ${published}`);
		continue;
	}

	if (publishedMs > cutoffMs) {
		const ageDays = ((Date.now() - publishedMs) / 86400000).toFixed(1);
		failures.push(
			`${name}@${version} is too new (${ageDays}d old). Must be at least ${MIN_AGE_DAYS} days old.`
		);
	}

	if (STRICT_PACKAGE_MODIFIED) {
		// Optional strict policy: disallow packages that have been updated recently,
		// even if an older version is pinned. This is usually too restrictive for
		// fast-moving ecosystems, so it is opt-in via DEP_AGE_STRICT_MODIFIED=1.
		const modifiedMs = Date.parse(modified);
		if (!Number.isFinite(modifiedMs)) {
			failures.push(`${name}@${version} has an unreadable package modified timestamp: ${modified}`);
			continue;
		}

		if (modifiedMs > cutoffMs) {
			const ageDays = ((Date.now() - modifiedMs) / 86400000).toFixed(1);
			failures.push(`${name} was updated too recently (${ageDays}d ago). Must be at least ${MIN_AGE_DAYS} days.`);
		}
	}
}

if (failures.length) {
	console.error(`Dependency age check failed (min age: ${MIN_AGE_DAYS} days):`);
	for (const f of failures) console.error(`- ${f}`);
	process.exit(1);
}

console.log(
	`Dependency age check passed (all direct dependency versions >= ${MIN_AGE_DAYS} days old${
		STRICT_PACKAGE_MODIFIED ? `, and no packages updated within ${MIN_AGE_DAYS} days` : ''
	}).`
);

