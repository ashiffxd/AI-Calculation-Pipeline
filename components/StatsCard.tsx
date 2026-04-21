'use client';

import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';

interface StatsCardProps {
  label: string;
  value: string;
  color: 'red' | 'green' | 'violet' | 'blue';
  delay?: number;
}

const colorMap = {
  red: { accent: '#ff6b6b', bg: 'rgba(255,107,107,0.08)', border: 'rgba(255,107,107,0.15)' },
  green: { accent: '#51cf66', bg: 'rgba(81,207,102,0.08)', border: 'rgba(81,207,102,0.15)' },
  violet: { accent: '#845ef7', bg: 'rgba(132,94,247,0.08)', border: 'rgba(132,94,247,0.15)' },
  blue: { accent: '#339af0', bg: 'rgba(51,154,240,0.08)', border: 'rgba(51,154,240,0.15)' },
};

export default function StatsCard({ label, value, color, delay = 0 }: StatsCardProps) {
  const c = colorMap[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <Card
        className="border-0 ring-0 overflow-hidden"
        style={{ background: c.bg, border: `1px solid ${c.border}` }}
      >
        <CardContent className="p-3">
          <p className="text-[10px] uppercase tracking-wider font-medium text-muted-foreground mb-1.5">
            {label}
          </p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: delay + 0.2 }}
            className="text-xl font-bold"
            style={{ color: c.accent }}
          >
            {value}
          </motion.p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
