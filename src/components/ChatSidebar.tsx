import React, { useEffect, useState, useRef } from 'react';
import { useWebSocketContext } from '../contexts/WebSocketContext';
import { Bot, User, MessageCircle, Send, StopCircle, Mic, BookOpen } from 'lucide-react';
import { useStudentStore } from '../utils/useStudentStore';

interface ChatSidebarProps {
    onLearnClick?: () => void;
}

interface ChatMessage {
    id: string;
    role: 'user' | 'ai';
    text: string;
    timestamp: Date;
}

export default function ChatSidebar({ onLearnClick }: ChatSidebarProps) {
    const { onAIResponse, sendTextQuery, sendContext, sendInterrupt, isConnected } = useWebSocketContext();
    const { profile, activeTopic } = useStudentStore();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const scrollRef = useRef<HTMLDivElement>(null);

    // Send context when connected
    useEffect(() => {
        if (isConnected && sendContext) {
            if (profile && activeTopic) {
                sendContext(`You are an AI Teacher for a ${profile.skill_level} student named ${profile.name} learning '${activeTopic}'. Base your explanations on this context and be extremely educational, clear, and interactive.`);
            } else if (profile) {
                sendContext(`You are an AI Teacher for a ${profile.skill_level} student named ${profile.name}. Be helpful, educational, and encouraging.`);
            } else {
                sendContext(''); // clear context
            }
        }
    }, [isConnected, profile, activeTopic, sendContext]);

    useEffect(() => {
        onAIResponse((text: string) => {
            setMessages((prev) => {
                const newMessages = [...prev];
                return [
                    ...newMessages,
                    {
                        id: Math.random().toString(36).substring(7),
                        role: 'ai',
                        text,
                        timestamp: new Date(),
                    },
                ];
            });
        });
    }, [onAIResponse]);

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputText.trim() || !isConnected) return;

        sendTextQuery(inputText.trim());
        setInputText('');
    };

    return (
        <div className="flex flex-col h-full bg-zinc-950/40 backdrop-blur-2xl border-l border-white/5 shadow-2xl overflow-hidden relative">
            {/* Subtle glow effects */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px] pointer-events-none"></div>

            {/* Header */}
            <div className="p-5 border-b border-white/5 flex items-center justify-between bg-zinc-900/40 shrink-0 z-10 relative">
                <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
                        <MessageCircle size={18} />
                    </div>
                    <div>
                        <h2 className="font-semibold text-zinc-100 text-sm tracking-wide">Interactive Coach</h2>
                        <p className="text-xs font-medium flex items-center gap-1.5 mt-0.5">
                            {isConnected ? (
                                <>
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
                                    </span>
                                    <span className="text-emerald-400">Live Transcript</span>
                                </>
                            ) : (
                                <>
                                    <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]"></span>
                                    <span className="text-rose-400">Disconnected</span>
                                </>
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onLearnClick}
                        title="Student & Learn"
                        className="flex items-center gap-1.5 text-indigo-300 hover:text-white px-3.5 py-1.5 rounded-full hover:bg-indigo-500/20 transition-all border border-indigo-500/20 hover:border-indigo-400/40"
                    >
                        <BookOpen size={14} />
                        <span className="text-xs font-semibold tracking-wide">Learn</span>
                    </button>
                    <button
                        onClick={() => {
                            sendInterrupt();
                            setMessages((prev) => [
                                ...prev,
                                {
                                    id: Math.random().toString(36).substring(7),
                                    role: 'ai',
                                    text: 'Context cleared. What else can I help you with?',
                                    timestamp: new Date(),
                                },
                            ]);
                        }}
                        title="Stop AI & Clear Context"
                        className="flex items-center justify-center text-rose-400 hover:text-white p-2 rounded-full hover:bg-rose-500/20 transition-all border border-rose-500/20 hover:border-rose-400/40"
                    >
                        <StopCircle size={16} />
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-5 space-y-6 scroll-smooth z-10 relative custom-scrollbar"
            >
                {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-70">
                        <div className="w-16 h-16 rounded-2xl bg-zinc-800/50 flex items-center justify-center border border-white/5 shadow-inner">
                            <Bot size={32} className="text-zinc-500" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-zinc-300">Listening to conversation</p>
                            <p className="text-xs text-zinc-500 max-w-[250px]">Speak into your microphone or type a message below to interact with the AI.</p>
                        </div>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                                }`}
                        >
                            <div
                                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-lg border border-white/10 ${msg.role === 'user'
                                    ? 'bg-gradient-to-br from-indigo-500 to-cyan-500 text-white'
                                    : 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white'
                                    }`}
                            >
                                {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                            </div>
                            <div
                                className={`max-w-[80%] px-4 py-3 text-sm shadow-md backdrop-blur-sm ${msg.role === 'user'
                                    ? 'bg-indigo-600/90 text-white rounded-2xl rounded-tr-sm border border-indigo-500/50'
                                    : 'bg-zinc-800/80 text-zinc-200 rounded-2xl rounded-tl-sm border border-white/10'
                                    }`}
                            >
                                <div className="flex items-center gap-2 mb-1.5">
                                    <span className={`text-[10px] uppercase tracking-wider font-bold ${msg.role === 'user' ? 'text-indigo-200' : 'text-violet-300'
                                        }`}>
                                        {msg.role === 'user' ? 'You' : 'AI Coach'}
                                    </span>
                                    <span className={`text-[10px] font-medium ${msg.role === 'user' ? 'text-indigo-300' : 'text-zinc-500'
                                        }`}>
                                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <p className="leading-relaxed drop-shadow-sm">{msg.text}</p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Input Area */}
            <div className="p-5 bg-zinc-900/60 border-t border-white/5 shrink-0 z-10 relative">
                <form onSubmit={handleSendMessage} className="relative flex items-center group">
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Type a message..."
                        disabled={!isConnected}
                        className="w-full bg-zinc-950/50 border border-zinc-700/50 text-zinc-100 text-sm rounded-full pl-5 pr-12 py-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed placeholder-zinc-500 shadow-inner group-hover:border-zinc-600"
                    />
                    <button
                        type="submit"
                        disabled={!inputText.trim() || !isConnected}
                        className="absolute right-2 p-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 text-white hover:opacity-90 disabled:opacity-50 disabled:from-zinc-700 disabled:to-zinc-700 disabled:text-zinc-400 transition-all shadow-md active:scale-95"
                    >
                        <Send size={14} className={inputText.trim() ? "translate-x-[1px] translate-y-[-1px]" : ""} />
                    </button>
                </form>
                <div className="mt-3 flex justify-center items-center gap-2">
                    <div className="h-px bg-gradient-to-r from-transparent via-zinc-700 to-transparent flex-1"></div>
                    <div className="text-[10px] text-zinc-500 flex items-center gap-1.5 px-2 font-medium tracking-wide uppercase">
                        <Mic size={10} className="text-indigo-400" />
                        Speak Naturally
                    </div>
                    <div className="h-px bg-gradient-to-r from-transparent via-zinc-700 to-transparent flex-1"></div>
                </div>
            </div>
        </div>
    );
}
