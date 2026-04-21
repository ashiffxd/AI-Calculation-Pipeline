'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import WorkflowCanvas from './WorkflowCanvas';
import WhatsAppChat from './WhatsAppChat';
import JsonViewer from './JsonViewer';
import StatsCard from './StatsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PipelineEvent } from '@/lib/types';

const STATUS_TO_STEP: Record<string, number> = {
  received: 1,
  downloading: 2,
  uploading_s3: 3,
  extracting: 4,
  validating: 6,
  calculating: 7,
  generating_pdf: 8,
  sending_reply: 9,
  completed: 10,
  failed: -1,
};

interface ChatMessage {
  id: string;
  text: string;
  from: 'user' | 'bot';
  image?: boolean;
  timestamp: string;
}

export default function Dashboard() {
  const [currentStep, setCurrentStep] = useState(0);
  const [events, setEvents] = useState<PipelineEvent[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [extractedData, setExtractedData] = useState<Record<string, unknown> | null>(null);
  const [calculations, setCalculations] = useState<Record<string, unknown>[] | null>(null);
  const [timer, setTimer] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  // SSE connection
  useEffect(() => {
    const evtSource = new EventSource('/api/events');

    evtSource.onmessage = (e) => {
      const event: PipelineEvent = JSON.parse(e.data);
      setEvents((prev) => [...prev, event]);

      const step = STATUS_TO_STEP[event.status] || 0;
      setCurrentStep(step);

      if (event.status === 'received') {
        setIsProcessing(true);
        setMessages((prev) => [
          ...prev,
          {
            id: `user-${Date.now()}`,
            text: 'Here\'s the structural drawing for the warehouse project',
            from: 'user' as const,
            image: true,
            timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `bot-ack-${Date.now()}`,
              text: '📐 Got your drawing, processing now... We\'ll send your EAIC report shortly!',
              from: 'bot' as const,
              timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
        }, 500);
      }

      if (event.status === 'extracting' && event.data && typeof event.data === 'object' && 'extraction' in (event.data as Record<string, unknown>)) {
        setExtractedData((event.data as Record<string, unknown>).extraction as Record<string, unknown>);
      }
      if (event.status === 'validating' && event.data && typeof event.data === 'object' && 'extraction' in (event.data as Record<string, unknown>)) {
        setExtractedData((event.data as Record<string, unknown>).extraction as Record<string, unknown>);
      }

      if (event.status === 'calculating' && event.data && typeof event.data === 'object' && 'calculations' in (event.data as Record<string, unknown>)) {
        setCalculations((event.data as Record<string, unknown>).calculations as Record<string, unknown>[]);
      }

      if (event.status === 'completed') {
        setIsProcessing(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-done-${Date.now()}`,
            text: '✅ *EAIC Report Ready*\n\n📊 Full calculation report generated!\n📄 Download your PDF report below.',
            from: 'bot' as const,
            timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    };

    return () => evtSource.close();
  }, []);

  // Timer
  useEffect(() => {
    if (!isProcessing) return;
    const interval = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [isProcessing]);

  const formatTime = useCallback((s: number) => {
    const min = Math.floor(s / 60);
    const sec = s % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  }, []);

  const completedSteps = currentStep > 0 ? Math.min(currentStep - 1, 10) : 0;

  return (
    <div className="min-h-screen canvas-grid">
      {/* ═══ TOP BAR ═══ */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1440px] mx-auto px-6 h-14 flex items-center justify-between">
          {/* Left: Logo */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff6b6b] to-[#ee5a24] flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                <path d="M2 20h20" /><path d="M5 20V8l7-5 7 5v12" /><path d="M9 20v-6h6v6" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">EAIC</h1>
              <p className="text-[10px] text-muted-foreground -mt-0.5">Engineering AI Calculations</p>
            </div>
            <Separator orientation="vertical" className="h-6 mx-2" />
            <span className="text-xs text-muted-foreground">Workflow Pipeline</span>
          </div>

          {/* Right: Status */}
          <div className="flex items-center gap-3">
            {isProcessing && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#ff6b6b] animate-blink" />
                <span className="text-xs font-mono text-[#ff6b6b]">Running</span>
                <span className="text-xs font-mono text-muted-foreground">{formatTime(timer)}</span>
              </motion.div>
            )}
            {currentStep === 10 && (
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <Badge className="bg-[var(--n8n-green)]/15 text-[var(--n8n-green)] border border-[var(--n8n-green)]/20 hover:bg-[var(--n8n-green)]/15">
                  Completed in {formatTime(timer)}
                </Badge>
              </motion.div>
            )}
            {currentStep === 0 && (
              <Badge variant="outline" className="text-muted-foreground border-border">
                Idle
              </Badge>
            )}
            <Separator orientation="vertical" className="h-6" />
            <div className="text-[10px] font-mono text-muted-foreground">
              {completedSteps}/10 steps
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
        {/* ═══ WORKFLOW CANVAS ═══ */}
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardHeader className="border-b border-border/30 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted-foreground">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Workflow
                </CardTitle>
              </div>
              {isProcessing && (
                <div className="flex items-center gap-1.5">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-3.5 h-3.5"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="#ff6b6b" strokeWidth="2.5">
                      <path d="M21 12a9 9 0 11-6.219-8.56" />
                    </svg>
                  </motion.div>
                  <span className="text-[10px] font-mono text-[#ff6b6b]">Processing step {currentStep}</span>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-6 overflow-x-auto">
            <WorkflowCanvas currentStep={currentStep} />
          </CardContent>
        </Card>

        {/* ═══ BOTTOM PANELS ═══ */}
        <div className="grid grid-cols-12 gap-5">
          {/* Left: Data panels */}
          <div className="col-span-7 space-y-5">
            {/* Idle state */}
            {currentStep === 0 && !extractedData && !calculations && (
              <Card className="border-border/50 bg-card/50 border-dashed">
                <CardContent className="py-16 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground/50">
                      <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground/80 mb-1">Waiting for input</h3>
                  <p className="text-xs text-muted-foreground max-w-xs">
                    Send a 2D structural drawing via WhatsApp to trigger the pipeline. Data will appear here.
                  </p>
                </CardContent>
              </Card>
            )}

            <AnimatePresence mode="popLayout">
              {extractedData && (
                <motion.div key="ext" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <JsonViewer data={extractedData} title="claude_vision_extraction.json" />
                </motion.div>
              )}
              {calculations && (
                <motion.div key="calc" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <JsonViewer data={calculations} title="calculation_results.json" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stats */}
            {currentStep >= 7 && calculations && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-4 gap-3">
                <StatsCard label="Steel Weight" value="2,450 kg" color="red" />
                <StatsCard label="Concrete Vol" value="12.5 m³" color="green" />
                <StatsCard label="Surface Area" value="340 m²" color="violet" />
                <StatsCard label="Components" value="24" color="blue" />
              </motion.div>
            )}

            {/* Event Log */}
            {events.length > 0 && (
              <Card className="border-border/50 bg-card/50">
                <CardHeader className="border-b border-border/30 py-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#ff6b6b]/60" />
                      <CardTitle className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                        Execution Log
                      </CardTitle>
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground/50">{events.length} events</span>
                  </div>
                </CardHeader>
                <ScrollArea className="h-40">
                  <div className="p-2 space-y-0.5">
                    {events.map((evt, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.02 }}
                        className="flex items-center gap-3 px-2 py-1.5 rounded-md hover:bg-muted/30 transition-colors"
                      >
                        <span className="text-[10px] font-mono text-muted-foreground/40 w-14 flex-shrink-0">
                          {new Date(evt.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[9px] font-mono h-4 px-1.5 border-0 ${
                            evt.status === 'completed'
                              ? 'bg-[var(--n8n-green)]/10 text-[var(--n8n-green)]'
                              : evt.status === 'failed'
                              ? 'bg-[#ff6b6b]/10 text-[#ff6b6b]'
                              : 'bg-[var(--n8n-blue)]/10 text-[var(--n8n-blue)]'
                          }`}
                        >
                          {evt.status}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground truncate">{evt.message}</span>
                      </motion.div>
                    ))}
                  </div>
                </ScrollArea>
              </Card>
            )}
          </div>

          {/* Right: WhatsApp */}
          <div className="col-span-5">
            <WhatsAppChat messages={messages} />
          </div>
        </div>
      </div>
    </div>
  );
}
