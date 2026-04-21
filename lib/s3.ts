import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT!,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME!;

async function downloadUrl(url: string, authHeader?: string): Promise<Buffer> {
  const { default: https } = await import('https');
  const { default: http } = await import('http');

  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const client = parsed.protocol === 'https:' ? https : http;
    const headers: Record<string, string> = {};
    if (authHeader) headers.Authorization = `Basic ${authHeader}`;

    const req = client.request({
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      method: 'GET',
      headers,
    }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        resolve(downloadUrl(res.headers.location));
        return;
      }
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    });

    req.on('error', reject);
    req.end();
  });
}

export async function uploadImageFromUrl(imageUrl: string, key: string): Promise<string> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');

  const buffer = await downloadUrl(imageUrl, authHeader);

  if (buffer.length === 0) {
    throw new Error('Downloaded empty image buffer');
  }

  const contentType = 'image/jpeg';

  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: `drawings/${key}`,
    Body: buffer,
    ContentType: contentType,
  }));

  return `drawings/${key}`;
}

export async function uploadPdf(pdfBuffer: Buffer, key: string): Promise<string> {
  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: `reports/${key}`,
    Body: pdfBuffer,
    ContentType: 'application/pdf',
  }));

  return `reports/${key}`;
}

export async function getSignedDownloadUrl(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });

  return getSignedUrl(s3, command, { expiresIn: 86400 }); // 24 hours
}

export async function getImageBuffer(key: string): Promise<Buffer> {
  const response = await s3.send(new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
  }));

  return Buffer.from(await response.Body!.transformToByteArray());
}
