import { NextRequest, NextResponse } from 'next/server';
import { createJob, updateJob } from '@/lib/event-store';
import { uploadImageFromUrl, uploadPdf, getSignedDownloadUrl, getImageBuffer } from '@/lib/s3';
import { extractFromDrawing } from '@/lib/vision';
import { validateExtraction } from '@/lib/validator';
import { calculateAll, getSummary } from '@/lib/calculator';
import { generateReport } from '@/lib/pdf';
import { sendWhatsAppWithMedia, formatSummaryMessage } from '@/lib/whatsapp';

export async function POST(req: NextRequest) {
  console.log('[Process] Received processing request');
  const body = await req.json();
  const { imageUrl, phoneNumber, jobId } = body;
  console.log(`[Process] imageUrl: ${imageUrl?.slice(0, 60)}..., phone: ${phoneNumber}, jobId: ${jobId || 'new'}`);

  if (!imageUrl || !phoneNumber) {
    return NextResponse.json({ error: 'imageUrl and phoneNumber required' }, { status: 400 });
  }

  // Use existing jobId from webhook, or create a new one for direct calls
  const activeJobId = jobId || createJob(phoneNumber, imageUrl).id;

  // Run pipeline async
  runPipeline(activeJobId, imageUrl, phoneNumber).catch((err) => {
    updateJob(activeJobId, { status: 'failed', error: err.message }, `Failed: ${err.message}`);
  });

  return NextResponse.json({ jobId: activeJobId, status: 'processing' });
}

async function runPipeline(jobId: string, imageUrl: string, phoneNumber: string) {
  try {
    // Step 1: Download & upload to R2
    console.log(`[${jobId}] Step 1: Downloading image...`);
    updateJob(jobId, { status: 'downloading' }, 'Downloading drawing from WhatsApp...');
    const imageKey = await uploadImageFromUrl(imageUrl, `${jobId}.jpg`);
    updateJob(jobId, { status: 'uploading_s3', s3ImageKey: imageKey }, 'Image stored in R2');
    console.log(`[${jobId}] Step 1 done: ${imageKey}`);

    // Step 2: Get image for Claude
    console.log(`[${jobId}] Step 2: Extracting with Claude Vision...`);
    updateJob(jobId, { status: 'extracting' }, 'Sending to Claude Vision API for extraction...');
    const imageBuffer = await getImageBuffer(imageKey);
    const base64 = imageBuffer.toString('base64');
    const extraction = await extractFromDrawing(base64, 'image/jpeg');
    updateJob(jobId, { status: 'extracting', extraction }, 'AI extraction complete');
    console.log(`[${jobId}] Step 2 done: ${extraction.components.length} components found`);

    // Step 3: Validate
    console.log(`[${jobId}] Step 3: Validating...`);
    updateJob(jobId, { status: 'validating' }, 'Validating extracted data...');
    const { extraction: validated, warnings } = validateExtraction(extraction);
    updateJob(jobId, { status: 'validating', extraction: validated }, `Validation done. ${warnings.length} warnings.`);
    console.log(`[${jobId}] Step 3 done: ${warnings.length} warnings`);

    // Step 4: Calculate
    console.log(`[${jobId}] Step 4: Calculating...`);
    updateJob(jobId, { status: 'calculating' }, 'Running calculation engine...');
    const calculations = calculateAll(validated);
    const summary = getSummary(calculations);
    updateJob(jobId, { status: 'calculating', calculations }, 'Calculations complete');
    console.log(`[${jobId}] Step 4 done: steel=${summary.total_steel_weight_kg}kg, concrete=${summary.total_concrete_volume_m3}m³`);

    // Step 5: Generate PDF
    console.log(`[${jobId}] Step 5: Generating PDF...`);
    updateJob(jobId, { status: 'generating_pdf' }, 'Generating branded EAIC PDF report...');
    const pdfBuffer = await generateReport({
      extraction: validated,
      calculations,
      summary,
      warnings,
      jobId,
    });
    const pdfKey = await uploadPdf(pdfBuffer, `${jobId}.pdf`);
    const pdfUrl = await getSignedDownloadUrl(pdfKey);
    updateJob(jobId, { status: 'generating_pdf', pdfUrl }, 'PDF report generated and stored in R2');
    console.log(`[${jobId}] Step 5 done: PDF uploaded`);

    // Step 6: Send WhatsApp reply
    console.log(`[${jobId}] Step 6: Sending WhatsApp reply...`);
    updateJob(jobId, { status: 'sending_reply' }, 'Sending report back via WhatsApp...');
    const message = formatSummaryMessage(summary);
    await sendWhatsAppWithMedia(phoneNumber, message, pdfUrl);
    updateJob(jobId, { status: 'completed', pdfUrl }, 'Report sent to engineer via WhatsApp!');
    console.log(`[${jobId}] ✅ Pipeline complete!`);
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(`[${jobId}] ❌ Pipeline failed at: ${error.message}`);
    console.error(error.stack);
    updateJob(jobId, { status: 'failed', error: error.message }, `Failed: ${error.message}`);
  }
}
