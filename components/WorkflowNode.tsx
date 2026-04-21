'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface WorkflowNodeProps {
  step: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  status: 'pending' | 'active' | 'completed';
  color: string;
  delay?: number;
}

export default function WorkflowNode({ step, title, description, icon, status, color, delay = 0 }: WorkflowNodeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay, type: 'spring', stiffness: 200, damping: 20 }}
    >
      <Card
        className={`
          relative w-[200px] border-0 ring-0 py-0 gap-0 overflow-visible cursor-default
          transition-all duration-300
          ${status === 'active'
            ? 'animate-n8n-pulse bg-card shadow-lg'
            : status === 'completed'
            ? 'bg-card shadow-md'
            : 'bg-card/50 opacity-40'
          }
        `}
        style={{
          borderLeft: `3px solid ${status === 'completed' ? 'var(--n8n-green)' : status === 'active' ? color : 'transparent'}`,
        }}
      >
        {/* Top color strip */}
        <div
          className="h-1 w-full rounded-t-xl"
          style={{
            background: status === 'pending'
              ? 'rgba(255,255,255,0.03)'
              : status === 'completed'
              ? 'var(--n8n-green)'
              : color,
            opacity: status === 'pending' ? 0.3 : 0.8,
          }}
        />

        <div className="px-3 py-3">
          {/* Icon + step badge */}
          <div className="flex items-center justify-between mb-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
              style={{
                background: status === 'completed'
                  ? 'rgba(81,207,102,0.15)'
                  : status === 'active'
                  ? `${color}22`
                  : 'rgba(255,255,255,0.04)',
              }}
            >
              {status === 'completed' ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400 }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--n8n-green)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </motion.div>
              ) : (
                <span style={{ color: status === 'active' ? color : 'rgba(255,255,255,0.3)' }}>
                  {icon}
                </span>
              )}
            </div>

            <Badge
              variant="outline"
              className={`text-[9px] font-mono h-4 px-1.5 border-0 ${
                status === 'active'
                  ? 'bg-[var(--n8n-red)]/10 text-[var(--n8n-red)]'
                  : status === 'completed'
                  ? 'bg-[var(--n8n-green)]/10 text-[var(--n8n-green)]'
                  : 'bg-white/[0.03] text-white/20'
              }`}
            >
              {status === 'active' ? 'RUNNING' : status === 'completed' ? 'DONE' : `#${step}`}
            </Badge>
          </div>

          {/* Title */}
          <h4
            className={`text-[12px] font-semibold leading-tight ${
              status === 'pending' ? 'text-white/30' : 'text-white/90'
            }`}
          >
            {title}
          </h4>
          <p className={`text-[10px] mt-0.5 leading-snug ${
            status === 'pending' ? 'text-white/15' : 'text-white/35'
          }`}>
            {description}
          </p>
        </div>

        {/* Connection dots (handles like n8n) */}
        {/* Left handle */}
        {step > 1 && (
          <div className="absolute -left-[5px] top-1/2 -translate-y-1/2 w-[10px] h-[10px] rounded-full border-2"
            style={{
              borderColor: status === 'completed' ? 'var(--n8n-green)' : status === 'active' ? color : 'rgba(255,255,255,0.1)',
              background: status !== 'pending' ? 'var(--card)' : 'var(--background)',
            }}
          />
        )}
        {/* Right handle */}
        {step < 10 && (
          <div className="absolute -right-[5px] top-1/2 -translate-y-1/2 w-[10px] h-[10px] rounded-full border-2"
            style={{
              borderColor: status === 'completed' ? 'var(--n8n-green)' : status === 'active' ? color : 'rgba(255,255,255,0.1)',
              background: status !== 'pending' ? 'var(--card)' : 'var(--background)',
            }}
          />
        )}
      </Card>
    </motion.div>
  );
}
