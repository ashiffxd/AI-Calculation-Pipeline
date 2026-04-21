import { NextResponse } from 'next/server';
import { getAllJobs } from '@/lib/event-store';

export async function GET() {
  const jobs = getAllJobs();
  console.log(`[Jobs] Fetching all jobs — found ${jobs.length} jobs`);
  return NextResponse.json({ jobs });
}
