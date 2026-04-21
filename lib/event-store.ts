import { ProcessingJob, PipelineEvent } from './types';

// In-memory store for demo — replace with DB for production
const jobs = new Map<string, ProcessingJob>();
const listeners = new Set<(event: PipelineEvent) => void>();

export function createJob(phoneNumber: string, imageUrl?: string): ProcessingJob {
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const job: ProcessingJob = {
    id,
    status: 'received',
    phoneNumber,
    imageUrl,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  jobs.set(id, job);
  emitEvent(id, 'received', 'Drawing received from WhatsApp');
  return job;
}

export function updateJob(id: string, updates: Partial<ProcessingJob>, message: string) {
  const job = jobs.get(id);
  if (!job) return;

  Object.assign(job, updates, { updatedAt: new Date().toISOString() });
  jobs.set(id, job);

  if (updates.status) {
    emitEvent(id, updates.status, message, updates);
  }
}

export function getJob(id: string): ProcessingJob | undefined {
  return jobs.get(id);
}

export function getAllJobs(): ProcessingJob[] {
  return Array.from(jobs.values()).sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function emitEvent(jobId: string, status: ProcessingJob['status'], message: string, data?: unknown) {
  const event: PipelineEvent = {
    jobId,
    status,
    message,
    data,
    timestamp: new Date().toISOString(),
  };

  for (const listener of listeners) {
    listener(event);
  }
}

export function subscribe(listener: (event: PipelineEvent) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
