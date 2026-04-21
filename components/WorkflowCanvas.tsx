'use client';

import { motion } from 'framer-motion';
import WorkflowNode from './WorkflowNode';

interface WorkflowCanvasProps {
  currentStep: number;
}

const NODE_ICONS = [
  <svg key="1" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>,
  <svg key="2" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>,
  <svg key="3" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.5 19H9a7 7 0 116.71-9h1.79a4.5 4.5 0 110 9z"/></svg>,
  <svg key="4" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>,
  <svg key="5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  <svg key="6" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
  <svg key="7" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>,
  <svg key="8" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  <svg key="9" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  <svg key="10" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>,
];

const NODE_COLORS = [
  '#25D366', // WhatsApp green
  '#ff922b', // Twilio orange
  '#339af0', // S3 blue
  '#845ef7', // Claude violet
  '#22b8cf', // Data cyan
  '#51cf66', // Validation green
  '#ff6b6b', // Calc red
  '#f06595', // PDF pink
  '#25D366', // WhatsApp green
  '#ffd43b', // Celebrate yellow
];

const STEPS = [
  { step: 1, title: 'WhatsApp Received', description: 'Photo of 2D drawing' },
  { step: 2, title: 'Twilio Webhook', description: 'Forwarded to server' },
  { step: 3, title: 'Store in S3', description: 'Securely stored' },
  { step: 4, title: 'Claude Vision', description: 'AI extraction' },
  { step: 5, title: 'Data Extracted', description: 'Structured JSON' },
  { step: 6, title: 'Validation', description: 'Units & profiles' },
  { step: 7, title: 'Calculate', description: 'Weights & volumes' },
  { step: 8, title: 'Generate PDF', description: 'Full report' },
  { step: 9, title: 'Send WhatsApp', description: 'Deliver report' },
  { step: 10, title: 'Complete', description: 'Under 5 minutes' },
];

// 2 rows of 5 nodes layout
const NODE_POSITIONS = [
  // Row 1: steps 1-5 left to right
  { x: 0, y: 0 },
  { x: 240, y: 0 },
  { x: 480, y: 0 },
  { x: 720, y: 0 },
  { x: 960, y: 0 },
  // Row 2: steps 6-10 right to left (snake pattern)
  { x: 960, y: 140 },
  { x: 720, y: 140 },
  { x: 480, y: 140 },
  { x: 240, y: 140 },
  { x: 0, y: 140 },
];

export default function WorkflowCanvas({ currentStep }: WorkflowCanvasProps) {
  const getStatus = (stepNum: number): 'pending' | 'active' | 'completed' => {
    if (stepNum < currentStep) return 'completed';
    if (stepNum === currentStep) return 'active';
    return 'pending';
  };

  // Generate SVG connector paths between nodes
  const connectors = [];
  for (let i = 0; i < 9; i++) {
    const from = NODE_POSITIONS[i];
    const to = NODE_POSITIONS[i + 1];
    const status = getStatus(i + 1);
    const nextStatus = getStatus(i + 2);

    // Horizontal connector
    if (i < 4) {
      // Row 1: left to right
      connectors.push({
        key: i,
        x1: from.x + 205,
        y1: from.y + 50,
        x2: to.x - 5,
        y2: to.y + 50,
        status: status === 'completed' ? 'done' : nextStatus === 'active' ? 'active' : 'idle',
      });
    } else if (i === 4) {
      // Vertical connector from row 1 to row 2 (step 5 to step 6)
      connectors.push({
        key: i,
        x1: from.x + 100,
        y1: from.y + 100,
        x2: to.x + 100,
        y2: to.y,
        status: status === 'completed' ? 'done' : nextStatus === 'active' ? 'active' : 'idle',
        vertical: true,
      });
    } else {
      // Row 2: right to left
      connectors.push({
        key: i,
        x1: from.x - 5,
        y1: from.y + 50,
        x2: to.x + 205,
        y2: to.y + 50,
        status: status === 'completed' ? 'done' : nextStatus === 'active' ? 'active' : 'idle',
      });
    }
  }

  return (
    <div className="relative w-full overflow-x-auto">
      <div className="relative" style={{ width: 1160, height: 260 }}>
        {/* SVG Connectors */}
        <svg className="absolute inset-0 pointer-events-none" width="1160" height="260">
          {connectors.map((c) => {
            const strokeColor = c.status === 'done' ? 'var(--n8n-green)' : c.status === 'active' ? '#ff6b6b' : 'rgba(255,255,255,0.06)';
            const opacity = c.status === 'done' ? 0.4 : c.status === 'active' ? 0.8 : 1;

            if (c.vertical) {
              return (
                <line
                  key={c.key}
                  x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2}
                  stroke={strokeColor}
                  strokeWidth="2"
                  opacity={opacity}
                  strokeDasharray={c.status === 'active' ? '6 4' : 'none'}
                  className={c.status === 'active' ? 'animate-flow' : ''}
                />
              );
            }

            return (
              <line
                key={c.key}
                x1={c.x1} y1={c.y1} x2={c.x2} y2={c.y2}
                stroke={strokeColor}
                strokeWidth="2"
                opacity={opacity}
                strokeDasharray={c.status === 'active' ? '6 4' : 'none'}
                className={c.status === 'active' ? 'animate-flow' : ''}
              />
            );
          })}
        </svg>

        {/* Nodes */}
        {STEPS.map((step, i) => (
          <div
            key={step.step}
            className="absolute"
            style={{ left: NODE_POSITIONS[i].x, top: NODE_POSITIONS[i].y }}
          >
            <WorkflowNode
              step={step.step}
              title={step.title}
              description={step.description}
              icon={NODE_ICONS[i]}
              status={getStatus(step.step)}
              color={NODE_COLORS[i]}
              delay={i * 0.05}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
