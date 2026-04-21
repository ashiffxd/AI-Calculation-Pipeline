import { DrawingExtraction, ComponentDetail } from './types';

const VALID_PROFILES: Record<string, string[]> = {
  ISMB: ['100', '125', '150', '175', '200', '225', '250', '300', '350', '400', '450', '500', '550', '600'],
  ISMC: ['75', '100', '125', '150', '175', '200', '225', '250', '300', '400'],
  ISLB: ['75', '100', '125', '150', '175', '200', '225', '250', '300', '350', '400'],
};

interface ValidationResult {
  extraction: DrawingExtraction;
  warnings: string[];
  isValid: boolean;
}

function normalizeProfile(profile: string | undefined): string | undefined {
  if (!profile) return undefined;

  let normalized = profile.toUpperCase().trim();

  // Fix common OCR/typo mistakes
  normalized = normalized.replace(/\s+/g, ' ');
  normalized = normalized.replace(/I\.S\.M\.B\.?/g, 'ISMB');
  normalized = normalized.replace(/I\.S\.M\.C\.?/g, 'ISMC');
  normalized = normalized.replace(/I\.S\.L\.B\.?/g, 'ISLB');
  normalized = normalized.replace(/I\.S\.A\.?/g, 'ISA');

  return normalized;
}

function convertToMm(value: number, unit: string): number {
  switch (unit) {
    case 'm': return value * 1000;
    case 'ft': return value * 304.8;
    case 'inch': return value * 25.4;
    case 'mm': return value;
    default: return value;
  }
}

export function validateExtraction(extraction: DrawingExtraction): ValidationResult {
  const warnings: string[] = [];
  const validatedComponents: ComponentDetail[] = [];

  for (const comp of extraction.components) {
    const normalized = { ...comp };

    // Normalize profile name
    normalized.profile = normalizeProfile(comp.profile);

    // Validate profile exists in lookup
    if (normalized.profile) {
      const parts = normalized.profile.split(' ');
      const profileType = parts[0];
      const profileSize = parts[1];

      if (VALID_PROFILES[profileType] && profileSize && !VALID_PROFILES[profileType].includes(profileSize)) {
        warnings.push(`Unknown profile size: ${normalized.profile}. Closest sizes: ${VALID_PROFILES[profileType].join(', ')}`);
      }
    }

    // Check for unreasonable dimensions
    const dims = comp.dimensions;
    if (dims.length) {
      const lengthMm = convertToMm(dims.length, dims.unit);
      if (lengthMm > 30000) {
        warnings.push(`${comp.name}: length ${dims.length}${dims.unit} seems unusually large (${lengthMm}mm)`);
      }
      if (lengthMm < 10) {
        warnings.push(`${comp.name}: length ${dims.length}${dims.unit} seems unusually small — possible unit error`);
      }
    }

    // Validate quantity
    if (comp.quantity <= 0) {
      normalized.quantity = 1;
      warnings.push(`${comp.name}: quantity was ${comp.quantity}, defaulting to 1`);
    }

    // Ensure unit consistency — normalize to mm
    if (dims.unit === 'ft' || dims.unit === 'inch') {
      warnings.push(`${comp.name}: dimensions in ${dims.unit} — verify conversion to metric`);
    }

    validatedComponents.push(normalized);
  }

  // Check confidence
  if (extraction.confidence < 0.5) {
    warnings.push(`Low extraction confidence (${extraction.confidence}). Manual review recommended.`);
  }

  return {
    extraction: { ...extraction, components: validatedComponents },
    warnings,
    isValid: warnings.length === 0,
  };
}
