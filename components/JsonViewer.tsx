'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface JsonViewerProps {
  data: unknown;
  title: string;
}

export default function JsonViewer({ data, title }: JsonViewerProps) {
  const [displayedText, setDisplayedText] = useState('');
  const fullText = JSON.stringify(data, null, 2);

  useEffect(() => {
    let idx = 0;
    setDisplayedText('');
    const interval = setInterval(() => {
      if (idx < fullText.length) {
        setDisplayedText(fullText.slice(0, idx + 3));
        idx += 3;
      } else {
        clearInterval(interval);
      }
    }, 8);
    return () => clearInterval(interval);
  }, [fullText]);

  return (
    <Card className="border-border/50 bg-card/50 overflow-hidden">
      {/* macOS-style title bar */}
      <CardHeader className="border-b border-border/30 py-2 flex-row items-center gap-3">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#ff5f57]/80" />
          <div className="w-3 h-3 rounded-full bg-[#febc2e]/80" />
          <div className="w-3 h-3 rounded-full bg-[#28c840]/80" />
        </div>
        <div className="flex items-center gap-2 flex-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground/40">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          <CardTitle className="text-[10px] font-mono text-muted-foreground/50 font-normal">
            {title}
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="flex max-h-72 overflow-auto">
          {/* Line numbers */}
          <div className="py-3 pl-3 pr-2 select-none border-r border-border/20 flex-shrink-0">
            {displayedText.split('\n').map((_, i) => (
              <div key={i} className="text-[10px] font-mono text-muted-foreground/20 leading-relaxed text-right h-[18px] w-6">
                {i + 1}
              </div>
            ))}
          </div>

          {/* Code */}
          <pre className="p-3 text-[11px] leading-relaxed font-mono flex-1 overflow-x-auto">
            <code>
              {displayedText.split('').map((char, i) => {
                let color = 'rgba(255,255,255,0.45)';
                if (char === '"') color = '#339af0';
                else if (char === ':') color = 'rgba(255,255,255,0.2)';
                else if (char === '{' || char === '}' || char === '[' || char === ']') color = '#845ef7';
                else if (/[0-9.]/.test(char) && i > 0 && displayedText[i-1] !== '"') color = '#ff922b';
                else if (char === ',') color = 'rgba(255,255,255,0.12)';
                return <span key={i} style={{ color }}>{char}</span>;
              })}
            </code>
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ duration: 0.5, repeat: Infinity }}
              style={{ color: '#ff6b6b' }}
            >
              |
            </motion.span>
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
