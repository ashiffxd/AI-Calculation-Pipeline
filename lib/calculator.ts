import { DrawingExtraction, CalculationResult } from './types';
import steelProfiles from '../data/steel-profiles.json';

const profiles = steelProfiles as Record<string, Record<string, { weight_kg_per_m: number }>>;

function toMetres(value: number, unit: string): number {
  switch (unit) {
    case 'mm': return value / 1000;
    case 'm': return value;
    case 'ft': return value * 0.3048;
    case 'inch': return value * 0.0254;
    default: return value;
  }
}

function getWeightPerMetre(profile: string | undefined): number | undefined {
  if (!profile) return undefined;

  const parts = profile.split(' ');
  const type = parts[0];
  const size = parts[1];

  if (profiles[type]?.[size]) {
    return profiles[type][size].weight_kg_per_m;
  }

  return undefined;
}

export function calculateAll(extraction: DrawingExtraction): CalculationResult[] {
  const results: CalculationResult[] = [];

  for (const comp of extraction.components) {
    const dims = comp.dimensions;
    const lengthM = dims.length ? toMetres(dims.length, dims.unit) : 0;
    const widthM = dims.width ? toMetres(dims.width, dims.unit) : 0;
    const heightM = dims.height ? toMetres(dims.height, dims.unit) : 0;
    const depthM = dims.depth ? toMetres(dims.depth, dims.unit) : 0;

    const result: CalculationResult = {
      component: comp.name,
      type: comp.type,
      profile: comp.profile,
      quantity: comp.quantity,
      length_m: lengthM,
    };

    // Steel members — weight calculation
    if (comp.material.toLowerCase().includes('steel') || comp.profile) {
      const wpm = getWeightPerMetre(comp.profile);
      if (wpm && lengthM > 0) {
        result.weight_per_m = wpm;
        result.total_weight_kg = wpm * lengthM * comp.quantity;
      }
    }

    // Concrete members — volume calculation
    if (comp.material.toLowerCase().includes('concrete') || comp.material.toLowerCase().includes('rcc')) {
      if (comp.type === 'slab' && lengthM && widthM) {
        const thickness = depthM || heightM || 0.15;
        result.volume_m3 = lengthM * widthM * thickness * comp.quantity;
        result.surface_area_m2 = lengthM * widthM * comp.quantity;
      } else if (comp.type === 'beam' && lengthM) {
        const w = widthM || 0.23;
        const d = depthM || heightM || 0.45;
        result.volume_m3 = lengthM * w * d * comp.quantity;
      } else if (comp.type === 'column' && heightM) {
        const w = widthM || 0.3;
        const d = depthM || widthM || 0.3;
        result.volume_m3 = heightM * w * d * comp.quantity;
      } else if (comp.type === 'footing') {
        const l = lengthM || 1.5;
        const w = widthM || 1.5;
        const d = depthM || heightM || 0.3;
        result.volume_m3 = l * w * d * comp.quantity;
      }
    }

    // Surface area for painting/plastering
    if (comp.type === 'wall' && lengthM && heightM) {
      result.surface_area_m2 = lengthM * heightM * comp.quantity * 2;
    }

    // Architectural — floor area for rooms/spaces/facilities
    if (comp.type === 'other' && lengthM && widthM) {
      result.surface_area_m2 = lengthM * widthM * comp.quantity;
    }

    // Slab area for any type with length and width
    if (!result.surface_area_m2 && comp.type === 'slab' && lengthM && widthM) {
      result.surface_area_m2 = lengthM * widthM * comp.quantity;
    }

    results.push(result);
  }

  return results;
}

export function getSummary(results: CalculationResult[]) {
  const totalSteelWeight = results.reduce((sum, r) => sum + (r.total_weight_kg || 0), 0);
  const totalConcreteVolume = results.reduce((sum, r) => sum + (r.volume_m3 || 0), 0);
  const totalSurfaceArea = results.reduce((sum, r) => sum + (r.surface_area_m2 || 0), 0);
  const totalComponents = results.reduce((sum, r) => sum + r.quantity, 0);

  return {
    total_steel_weight_kg: Math.round(totalSteelWeight * 100) / 100,
    total_steel_weight_tonnes: Math.round(totalSteelWeight / 10) / 100,
    total_concrete_volume_m3: Math.round(totalConcreteVolume * 1000) / 1000,
    total_surface_area_m2: Math.round(totalSurfaceArea * 100) / 100,
    total_components: totalComponents,
    component_count: results.length,
  };
}
