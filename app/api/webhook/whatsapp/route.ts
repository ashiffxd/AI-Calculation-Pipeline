import { NextRequest, NextResponse } from 'next/server';
import { createJob, updateJob } from '@/lib/event-store';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function POST(req: NextRequest) {
  const formData = await req.formData();

  const from = formData.get('From') as string;
  const numMedia = parseInt(formData.get('NumMedia') as string || '0', 10);
  const body = formData.get('Body') as string || '';

  console.log(`[Webhook] Incoming WhatsApp message from: ${from}`);
  console.log(`[Webhook] Body: "${body}", NumMedia: ${numMedia}`);

  // Check if message has an image
  if (numMedia === 0) {
    console.log('[Webhook] No media attached — sending welcome message');
    await sendWhatsAppMessage(from, '👋 Welcome to EAIC! Please send a photo of your 2D engineering drawing and we\'ll generate a detailed calculation report for you.');

    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      { headers: { 'Content-Type': 'text/xml' } }
    );
  }

  const mediaUrl = formData.get('MediaUrl0') as string;
  const mediaContentType = formData.get('MediaContentType0') as string;
  console.log('Media URL:', mediaUrl);
  console.log('Media Content Type:', mediaContentType);

  // Only accept images
  if (!mediaContentType?.startsWith('image/')) {
    console.log(`[Webhook] Non-image media received: ${mediaContentType} — rejecting`);
    await sendWhatsAppMessage(from, '⚠️ Please send an image of a 2D drawing. We currently support JPG, PNG formats.');

    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      { headers: { 'Content-Type': 'text/xml' } }
    );
  }

  // Create job and start processing
  console.log('[Webhook] Image received — creating job');
  const job = createJob(from, mediaUrl);
  console.log(`[Webhook] Job created: ${job.id}`);

  // Send acknowledgment
  console.log('[Webhook] Sending acknowledgment to user');
  await sendWhatsAppMessage(from, '📐 Got your drawing, processing now... We\'ll send your EAIC report shortly!');

  // Trigger the processing pipeline
  console.log(`[Webhook] Triggering processing pipeline for job: ${job.id}`);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  fetch(`${appUrl}/api/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageUrl: mediaUrl,
      phoneNumber: from,
      jobId: job.id,
    }),
  }).catch((err) => {
    console.error(`[Webhook] Pipeline trigger failed for job ${job.id}:`, err.message);
    updateJob(job.id, { status: 'failed', error: err.message }, `Pipeline trigger failed: ${err.message}`);
  });

  return new NextResponse(
    '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
    { headers: { 'Content-Type': 'text/xml' } }
  );
}
