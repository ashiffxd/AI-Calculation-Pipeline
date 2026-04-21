'use client';

import { motion } from 'framer-motion';

interface PipelineStepProps {
  step: number;
  title: string;
  description: string;
  icon: string;
  status: 'pending' | 'active' | 'completed';
  delay?: number;
}

export default function PipelineStep({ step, title, description, icon, status, delay = 0 }: PipelineStepProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`relative flex items-start gap-3 px-3 py-2.5 rounded-xl transition-all duration-500 group ${
        status === 'active'
          ? 'bg-[#4f8fff]/[0.06] border border-[#4f8fff]/15'
          : status === 'completed'
          ? 'bg-[#10b981]/[0.03]'
          : 'hover:bg-white/[0.01]'
      }`}
    >
      {/* Node circle */}
      <div className="relative flex-shrink-0 z-10">
        <div
          className={`w-[18px] h-[18px] rounded-full flex items-center justify-center transition-all duration-500 mt-0.5 ${
            status === 'active'
              ? 'bg-[#4f8fff] shadow-[0_0_12px_rgba(79,143,255,0.4)]'
              : status === 'completed'
              ? 'bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,0.3)]'
              : 'bg-white/[0.06] border border-white/[0.08]'
          }`}
        >
          {status === 'completed' ? (
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              width="10" height="10" viewBox="0 0 24 24" fill="none"
              stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </motion.svg>
          ) : status === 'active' ? (
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-[6px] h-[6px] rounded-full bg-white"
            />
          ) : (
            <span className="text-[8px] text-white/25 font-mono font-bold">{step}</span>
          )}
        </div>
        {/* Pulse ring for active */}
        {status === 'active' && (
          <div className="absolute inset-0 mt-0.5 w-[18px] h-[18px] rounded-full border border-[#4f8fff]/30 animate-pulse-ring" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-mono transition-colors duration-300 ${
            status === 'active' ? 'text-[#4f8fff]/60' :
            status === 'completed' ? 'text-[#10b981]/40' :
            'text-white/15'
          }`}>
            {String(step).padStart(2, '0')}
          </span>
          {status === 'active' && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              className="flex items-center gap-1 overflow-hidden"
            >
              <div className="w-1 h-1 rounded-full bg-[#4f8fff] animate-blink" />
              <span className="text-[8px] font-mono font-bold text-[#4f8fff] uppercase tracking-wider">
                Active
              </span>
            </motion.div>
          )}
        </div>
        <h3
          className={`text-[13px] font-semibold leading-tight mt-0.5 transition-colors duration-300 ${
            status === 'active' ? 'text-white' :
            status === 'completed' ? 'text-white/70' :
            'text-white/25'
          }`}
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          {title}
        </h3>
        <p className={`text-[10px] leading-snug mt-0.5 transition-colors duration-300 ${
          status === 'active' ? 'text-white/40' :
          status === 'completed' ? 'text-white/25' :
          'text-white/12'
        }`}>
          {description}
        </p>
      </div>

      {/* Right icon */}
      <span className={`text-sm flex-shrink-0 mt-0.5 transition-opacity duration-300 ${
        status === 'pending' ? 'opacity-20' :
        status === 'active' ? 'opacity-80' :
        'opacity-40'
      }`}>
        {icon}
      </span>
    </motion.div>
  );
}
