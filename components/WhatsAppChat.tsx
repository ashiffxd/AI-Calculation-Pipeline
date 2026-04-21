'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Message {
  id: string;
  text: string;
  from: 'user' | 'bot';
  image?: boolean;
  timestamp: string;
}

interface WhatsAppChatProps {
  messages: Message[];
}

export default function WhatsAppChat({ messages }: WhatsAppChatProps) {
  return (
    <Card className="border-border/50 bg-card/50 h-full flex flex-col overflow-hidden">
      {/* Header */}
      <CardHeader className="border-b border-border/30 py-2.5 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#25D366] to-[#128C7E] flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                </svg>
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#25D366] border-2 border-card" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">EAIC Bot</p>
              <p className="text-[10px] text-[#25D366]">online</p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9px] border-[#25D366]/20 text-[#25D366]/70">
            Connected
          </Badge>
        </div>
      </CardHeader>

      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0">
        <CardContent className="p-4 space-y-3 min-h-[400px]">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-[400px] text-center">
              <div className="w-14 h-14 rounded-full bg-muted/30 flex items-center justify-center mb-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground/30">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                </svg>
              </div>
              <p className="text-xs text-muted-foreground/60 font-medium mb-1">No messages yet</p>
              <p className="text-[10px] text-muted-foreground/30 max-w-[180px]">
                Send a drawing via WhatsApp to start
              </p>
              <div className="flex gap-1 mt-4">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{ opacity: [0.15, 0.4, 0.15] }}
                    transition={{ duration: 2, delay: i * 0.3, repeat: Infinity }}
                    className="w-1 h-1 rounded-full bg-muted-foreground"
                  />
                ))}
              </div>
            </div>
          )}

          <AnimatePresence>
            {messages.map((msg, i) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 ${
                    msg.from === 'user'
                      ? 'bg-[#005c4b] rounded-2xl rounded-tr-sm'
                      : 'bg-muted/50 border border-border/30 rounded-2xl rounded-tl-sm'
                  }`}
                >
                  {msg.image && (
                    <div className="w-48 h-36 rounded-lg mb-2 overflow-hidden border border-white/[0.06] bg-muted/30 flex flex-col items-center justify-center gap-1.5">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/25">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                        <circle cx="8.5" cy="8.5" r="1.5"/>
                        <polyline points="21 15 16 10 5 21"/>
                      </svg>
                      <span className="text-[8px] font-mono text-muted-foreground/20">structural_drawing.jpg</span>
                    </div>
                  )}
                  <p className="text-[12px] leading-relaxed whitespace-pre-wrap text-white/80">{msg.text}</p>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="text-[9px] text-white/20">{msg.timestamp}</span>
                    {msg.from === 'user' && (
                      <svg width="14" height="8" viewBox="0 0 16 11" fill="none">
                        <path d="M11.071 0.929L4.929 7.071 2.464 4.607" stroke="#53bdeb" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M14.071 0.929L7.929 7.071 6.464 5.607" stroke="#53bdeb" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </CardContent>
      </ScrollArea>

      {/* Input bar */}
      <div className="px-3 py-2.5 border-t border-border/30 flex items-center gap-2 flex-shrink-0">
        <div className="w-7 h-7 rounded-full bg-muted/30 flex items-center justify-center text-muted-foreground/30">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/>
          </svg>
        </div>
        <div className="flex-1 h-8 rounded-full bg-muted/20 border border-border/30 flex items-center px-3">
          <span className="text-[11px] text-muted-foreground/30">Type a message</span>
        </div>
        <div className="w-7 h-7 rounded-full bg-muted/30 flex items-center justify-center text-muted-foreground/30">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
          </svg>
        </div>
      </div>
    </Card>
  );
}
