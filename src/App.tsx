/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, 
  Baby, 
  Zap, 
  Send, 
  TrendingUp, 
  ShieldCheck, 
  Info,
  ChevronRight,
  Loader2,
  Percent,
  Lock
} from 'lucide-react';

type Mode = 'eli5' | 'safety' | 'pro';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  blocked?: boolean;
}

export default function App() {
  const [mode, setMode] = useState<Mode>('eli5');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Safety mode state
  const [risk, setRisk] = useState(1.85);
  const [hasStopLoss, setHasStopLoss] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt: input, 
          mode,
          risk: mode === 'safety' ? risk : undefined,
          hasStopLoss: mode === 'safety' ? hasStopLoss : undefined
        }),
      });

      const data = await response.json();
      
      if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${data.error}` }]);
      } else {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: data.answer,
          blocked: data.blocked
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Is the server running?' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen bg-zinc-950 text-zinc-300 font-sans flex flex-col overflow-hidden select-none">
      {/* Header */}
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-8 bg-zinc-950/50 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-zinc-950 font-bold shrink-0">TM</div>
          <h1 className="text-xl font-semibold text-white tracking-tight">TradeMentor AI</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]"></span>
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-500">System: Active</span>
          </div>
          <div className="h-4 w-px bg-zinc-800"></div>
          <div className="text-xs text-zinc-500 font-mono">LATENCY: {isLoading ? '...' : '142ms'}</div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 border-r border-zinc-800 bg-zinc-900/20 p-6 flex flex-col gap-8 shrink-0">
          <Section label="Analysis Mode">
            <div className="space-y-2">
              <ModeButton 
                active={mode === 'eli5'} 
                onClick={() => setMode('eli5')}
                icon="🍲"
                label="ELI5 Mode"
              />
              <ModeButton 
                active={mode === 'safety'} 
                onClick={() => setMode('safety')}
                icon="🛡️"
                label="Safety Pilot"
              />
              <ModeButton 
                active={mode === 'pro'} 
                onClick={() => setMode('pro')}
                icon="⚡"
                label="Pro Checklist"
              />
            </div>
          </Section>

          {mode === 'safety' ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <Section label="Safety Monitor">
                <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/30">
                  <div className="text-[10px] uppercase tracking-wider text-red-400 mb-1">Risk Threshold</div>
                  <div className="text-2xl font-mono text-white mb-4">{risk}%</div>
                  <input 
                    type="range" 
                    min="0.1" 
                    max="5" 
                    step="0.05"
                    value={risk}
                    onChange={(e) => setRisk(parseFloat(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer h-1 bg-zinc-800 rounded-full mb-2"
                  />
                  <div className="flex justify-between items-center mt-4 pt-4 border-t border-red-900/20">
                    <span className="text-[10px] text-zinc-500 uppercase">Stop Loss</span>
                    <button 
                      onClick={() => setHasStopLoss(!hasStopLoss)}
                      className={`text-[10px] px-2 py-0.5 rounded font-bold transition-colors ${hasStopLoss ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}
                    >
                      {hasStopLoss ? 'ACTIVE' : 'OFF'}
                    </button>
                  </div>
                </div>
              </Section>
            </motion.div>
          ) : (
             <Section label="Mood Context">
                <div className="p-4 rounded-xl bg-emerald-950/10 border border-emerald-900/20">
                   <p className="text-xs text-zinc-400 italic leading-relaxed">
                      {mode === 'eli5' && "\"Imagine you're at the National Stadium...\""}
                      {mode === 'pro' && "\"Maintain professional discipline. Trend is your friend.\""}
                   </p>
                </div>
             </Section>
          )}

          <div className="mt-auto space-y-4">
            <div className="text-[10px] text-zinc-600 leading-tight font-mono uppercase">
              FastAPI Context: <span className="text-zinc-400">Connected</span><br/>
              Gemini Fallback: <span className="text-zinc-400">Ready</span>
            </div>
          </div>
        </aside>

        {/* Chat Interface */}
        <section className="flex-1 flex flex-col relative bg-zinc-950">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-8 space-y-8 scroll-smooth"
          >
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                <div className="w-16 h-16 border-2 border-zinc-800 rounded-2xl flex items-center justify-center mb-6">
                  <TrendingUp size={32} />
                </div>
                <h2 className="text-xl font-semibold text-white mb-2">TradeMentor Assistant</h2>
                <p className="text-sm max-w-sm">
                  {mode === 'eli5' && "Ready to explain complex trading using biryani and cricket metaphors."}
                  {mode === 'safety' && "I'll double check your entries for risk and discipline."}
                  {mode === 'pro' && "Strict 4-step protocol for institutional grade analysis."}
                </p>
              </div>
            )}

            <AnimatePresence mode="popLayout">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[80%] bg-emerald-600 text-white p-4 rounded-2xl rounded-tr-none shadow-lg text-sm">
                      {msg.content}
                    </div>
                  ) : (
                    <div className={`max-w-[85%] bg-zinc-900 border ${msg.blocked ? 'border-red-900 bg-red-950/10' : 'border-zinc-800'} p-6 rounded-2xl rounded-tl-none shadow-xl`}>
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-5 h-5 bg-emerald-500 rounded flex items-center justify-center text-[10px] font-bold text-zinc-950 italic">AI</div>
                        <span className="text-xs font-semibold text-zinc-400">TradeMentor {mode.toUpperCase()}</span>
                        {msg.blocked && <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded font-bold uppercase ml-auto tracking-tighter">Trade Blocked</span>}
                      </div>
                      <div className="space-y-4 text-zinc-300 leading-relaxed text-sm whitespace-pre-wrap font-serif">
                        {msg.content}
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            
            {isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                <div className="bg-zinc-900/50 border border-zinc-800/50 p-4 rounded-2xl rounded-tl-none flex items-center gap-3">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Safety Overlay */}
          {mode === 'safety' && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
              <div className="px-4 py-2 bg-amber-950/40 border border-amber-900/50 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-3">
                <span className="text-amber-500">⚠️</span>
                <span className="text-[10px] text-amber-200 uppercase tracking-widest font-bold">Safety Pilot Active: {risk}% Limit</span>
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="p-8 shrink-0">
            <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-2 flex items-center shadow-2xl ring-1 ring-zinc-800/50">
              <form onSubmit={handleSubmit} className="flex-1 flex items-center">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about margins, leverage, or biryani..." 
                  className="bg-transparent border-none focus:ring-0 flex-1 px-4 text-sm text-white placeholder-zinc-600 outline-none" 
                />
                <button 
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 h-10 px-6 rounded-xl text-sm font-bold text-zinc-950 transition-all uppercase tracking-tighter shrink-0"
                >
                  Analyze
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="h-10 border-t border-zinc-900 bg-zinc-950 px-8 flex items-center justify-center shrink-0">
        <p className="text-[10px] text-zinc-600 font-bold tracking-[0.2em] uppercase">
          Educational Only • Not Financial Advice • Consult a Professional
        </p>
      </footer>
    </div>
  );
}

function Section({ label, children }: { label: string, children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold block">
        {label}
      </label>
      {children}
    </div>
  );
}

function ModeButton({ active, label, icon, onClick }: { active: boolean, label: string, icon: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${
        active 
          ? 'border-zinc-700 bg-zinc-800/50 text-white shadow-lg' 
          : 'border-transparent text-zinc-500 hover:border-zinc-800 hover:bg-zinc-900/50 hover:text-zinc-300'
      }`}
    >
      <div className="flex items-center gap-3">
        <span className="text-lg">{icon}</span>
        <span className="text-sm font-medium">{label}</span>
      </div>
      {active && <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter">ACTIVE</span>}
    </button>
  );
}

