#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const ATTR_MAP = {
  "close_shot": "closeShot",
  "driving_layup": "drivingLayup",
  "driving_dunk": "drivingDunk",
  "standing_dunk": "standingDunk",
  "post_control": "postControl",
  "mid_range_shot": "midRange",
  "three_point_shot": "threePt",
  "free_throw": "freeThrow",
  "pass_accuracy": "passAccuracy",
  "ball_handle": "ballHandle",
  "speed_with_ball": "speedWithBall",
  "interior_defense": "interiorDefense",
  "perimeter_defense": "perimeterDefense",
  "steal": "steal",
  "block": "block",
  "offensive_rebound": "offRebound",
  "defensive_rebound": "defRebound",
  "speed": "speed",
  "agility": "agility",
  "strength": "strength",
  "vertical": "vertical",
  "stamina": "stamina"
};

function mapAttributes(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    const mapped = ATTR_MAP[k] ?? k;
    out[mapped] = v;
  }
  return out;
}

function mapPhysicalConstraints(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const result = {};
  if (typeof raw.min_height_inches === 'number') result.minHeightInches = raw.min_height_inches;
  if (typeof raw.max_height_inches === 'number') result.maxHeightInches = raw.max_height_inches;
  if (typeof raw.min_weight_lbs === 'number') result.minWeightLbs = raw.min_weight_lbs;
  if (typeof raw.max_weight_lbs === 'number') result.maxWeightLbs = raw.max_weight_lbs;
  if (typeof raw.min_wingspan_inches === 'number') result.minWingspanInches = raw.min_wingspan_inches;
  if (raw.max_wingspan_inches !== undefined) result.maxWingspanInches = raw.max_wingspan_inches;
  return Object.keys(result).length ? result : undefined;
}

function mapCapBreakerRecommendations(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const targetAttributes = Array.isArray(raw.target_attributes)
    ? raw.target_attributes.filter((item) => typeof item === 'string').map((id) => ATTR_MAP[id] ?? id)
    : [];
  if (targetAttributes.length === 0 || typeof raw.allocation_points !== 'number' || typeof raw.rationale !== 'string') {
    return undefined;
  }
  return {
    targetAttributes,
    allocationPoints: raw.allocation_points,
    rationale: raw.rationale
  };
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

async function main() {
  const argv = process.argv.slice(2);
  const src = argv[0] || path.resolve(process.cwd(), '.external-research', 'blueprint state engine.json');
  const dataFile = path.resolve(process.cwd(), 'src', 'lib', 'data', '2k26-launch.json');

  if (!fs.existsSync(src)) {
    console.error('Source file not found:', src);
    process.exit(2);
  }
  if (!fs.existsSync(dataFile)) {
    console.error('Game data file not found:', dataFile);
    process.exit(2);
  }

  const external = JSON.parse(fs.readFileSync(src, 'utf8'));
  const appData = JSON.parse(fs.readFileSync(dataFile, 'utf8'));

  appData.archetypes = appData.archetypes || [];

  const existingIds = new Set(appData.archetypes.map(a => a.id));

  let added = 0;

  for (const ext of external.archetypes || []) {
    const id = ext.id || slugify(ext.display_name || ext.label || 'arch');
    const defaultAttributes = mapAttributes(ext.optimal_attributes || ext.defaultAttributes || {});
    const caps = mapAttributes(ext.caps || ext.optimal_attributes || {});
    const eligiblePositions = Array.isArray(ext.eligible_positions)
      ? ext.eligible_positions.filter((p) => typeof p === 'string')
      : undefined;
    const physicalConstraints = mapPhysicalConstraints(ext.physical_constraints);
    const capBreakerRecommendations = mapCapBreakerRecommendations(ext.cap_breaker_recommendations);

    const archetype = {
      id,
      label: ext.display_name || ext.label || id,
      defaultAttributes,
      caps,
      ...(eligiblePositions ? { eligiblePositions } : {}),
      ...(physicalConstraints ? { physicalConstraints } : {}),
      ...(capBreakerRecommendations ? { capBreakerRecommendations } : {})
    };

    const existing = appData.archetypes.find((a) => a.id === id);
    if (existing) {
      let updated = false;
      if (!existing.eligiblePositions && archetype.eligiblePositions) {
        existing.eligiblePositions = archetype.eligiblePositions;
        updated = true;
      }
      if (!existing.physicalConstraints && archetype.physicalConstraints) {
        existing.physicalConstraints = archetype.physicalConstraints;
        updated = true;
      }
      if (!existing.capBreakerRecommendations && archetype.capBreakerRecommendations) {
        existing.capBreakerRecommendations = archetype.capBreakerRecommendations;
        updated = true;
      }
      if (updated) {
        added++;
      } else {
        console.warn('Skipping existing archetype id (already up to date):', id);
      }
      continue;
    }

    appData.archetypes.push(archetype);
    existingIds.add(id);
    added++;
  }

  if (added === 0) {
    console.log('No new archetypes to add.');
    return;
  }

  // Backup original file
  const backup = dataFile + '.bak.' + Date.now();
  fs.copyFileSync(dataFile, backup);
  fs.writeFileSync(dataFile, JSON.stringify(appData, null, 2) + '\n', 'utf8');

  console.log(`Imported ${added} archetype(s) from ${path.basename(src)} to ${dataFile}`);
  console.log('Backup saved to', backup);
}

main().catch((err) => { console.error(err); process.exit(1); });
