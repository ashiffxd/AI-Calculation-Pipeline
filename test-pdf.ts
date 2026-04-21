import { readFileSync } from 'fs';
import { extractFromDrawing } from './lib/vision';
import { validateExtraction } from './lib/validator';
import { calculateAll, getSummary } from './lib/calculator';
import { generateReport } from './lib/pdf';
import { writeFileSync } from 'fs';

async function main() {
  // Read the actual drawing image
  const imageBuffer = readFileSync('./drawing-page4-004.jpg');
  const base64 = imageBuffer.toString('base64');

  console.log('Step 1: Sending to Claude Vision...');
  const extraction = await extractFromDrawing(base64, 'image/jpeg');
  console.log(`Extracted: ${extraction.components.length} components, type: ${extraction.drawing_type}`);
  console.log('Components:', extraction.components.map(c => c.name).join(', '));

  console.log('\nStep 2: Validating...');
  const { extraction: validated, warnings } = validateExtraction(extraction);
  console.log(`Warnings: ${warnings.length}`);

  console.log('\nStep 3: Calculating...');
  const calculations = calculateAll(validated);
  const summary = getSummary(calculations);
  console.log(`Area: ${summary.total_surface_area_m2} m², Components: ${summary.total_components}`);

  console.log('\nStep 4: Generating PDF...');
  const pdfBuffer = await generateReport({
    extraction: validated,
    calculations,
    summary,
    warnings,
    jobId: 'demo_architectural_001',
  });

  writeFileSync('test-report.pdf', pdfBuffer);
  console.log('✅ PDF saved to test-report.pdf');
}

main().catch(console.error);
