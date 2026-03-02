'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import TalkingHead from '@/components/TalkingHead';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
}

interface AIChatTutorProps {
    studentId: string;
    topic: string;
}

export default function AIChatTutor({ studentId, topic }: AIChatTutorProps) {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: "1",
            role: 'assistant',
            content: `Hello! I'm your AI Tutor. Let's start learning about **${topic}**. What do you already know about this, or should we start from the absolute basics?`
        }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [currentSpokenText, setCurrentSpokenText] = useState<string | undefined>(undefined);
    const [isMuted, setIsMuted] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const handleSend = async () => {
        if (!input.trim() || isTyping) return;

        const userMsg = input.trim();
        const newUserMessage: Message = { id: Date.now().toString(), role: 'user', content: userMsg };

        setMessages(prev => [...prev, newUserMessage]);
        setInput('');
        setIsTyping(true);

        const assistantMsgId = (Date.now() + 1).toString();
        setMessages(prev => [...prev, { id: assistantMsgId, role: 'assistant', content: '' }]);

        try {
            const response = await fetch('http://localhost:8000/api/learn/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: studentId,
                    topic: topic,
                    message: userMsg
                })
            });

            if (!response.body) throw new Error("No response body");

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let runningContent = '';

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                runningContent += chunk;

                // Send complete sentences to the avatar to speak
                if (!isMuted && (chunk.includes('.') || chunk.includes('!') || chunk.includes('?'))) {
                    setCurrentSpokenText(runningContent);
                }

                setMessages(prev =>
                    prev.map(msg =>
                        msg.id === assistantMsgId
                            ? { ...msg, content: runningContent }
                            : msg
                    )
                );
            }

            if (!isMuted) setCurrentSpokenText(runningContent);

        } catch (error) {
            console.error("Chat streaming failed", error);
            setMessages(prev =>
                prev.map(msg =>
                    msg.id === assistantMsgId
                        ? { ...msg, content: "Sorry, I had trouble connecting. Make sure the local Llama3.2 model is running." }
                        : msg
                )
            );
        } finally {
            setIsTyping(false);
        }
    };

    return (
        <div className="flex h-full w-full bg-zinc-950 text-white overflow-hidden">

            {/* ──────── LEFT: 3D Avatar Section ──────── */}
            <div className="w-[45%] shrink-0 h-full relative flex flex-col border-r border-zinc-800/50">
                {/* Gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-purple-950/30 via-zinc-950 to-blue-950/20 pointer-events-none" />

                {/* Avatar container */}
                <div className="relative flex-1 z-0">
                    <TalkingHead textToSpeak={isMuted ? undefined : currentSpokenText} />
                </div>

                {/* Avatar status bar */}
                <div className="relative z-10 px-5 py-3 bg-zinc-900/80 backdrop-blur-lg border-t border-zinc-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                            <Sparkles className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-white leading-tight">AI Teacher</p>
                            <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                                {isTyping ? (
                                    <span className="text-purple-400 animate-pulse">Speaking...</span>
                                ) : (
                                    'Listening'
                                )}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsMuted(!isMuted)}
                        className={`p-2 rounded-lg transition-all ${isMuted ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'}`}
                        title={isMuted ? 'Unmute teacher' : 'Mute teacher'}
                    >
                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                </div>
            </div>

            {/* ──────── RIGHT: Chat Section ──────── */}
            <div className="flex-1 h-full flex flex-col relative min-w-0">
                {/* Chat header */}
                <div className="shrink-0 px-6 py-4 bg-zinc-900/60 backdrop-blur-md border-b border-zinc-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <Bot className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-white leading-tight">Chat with Tutor</h2>
                            <p className="text-[11px] text-zinc-400 font-medium">{topic}</p>
                        </div>
                    </div>
                    <div className="px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[10px] font-bold tracking-wider flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" />
                        LLAMA 3.2
                    </div>
                </div>

                {/* Messages area */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5 custom-scrollbar scroll-smooth">
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex gap-3 items-start animate-in fade-in slide-in-from-bottom-2 duration-300 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                        >
                            {/* Avatar icon */}
                            <div className={`w-8 h-8 rounded-xl flex shrink-0 items-center justify-center shadow-lg ${msg.role === 'user'
                                    ? 'bg-gradient-to-tr from-blue-600 to-cyan-500'
                                    : 'bg-gradient-to-tr from-purple-600 to-pink-500'
                                }`}>
                                {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
                            </div>

                            {/* Message bubble */}
                            <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[80%]`}>
                                <span className="text-[10px] text-zinc-500 mb-1 px-1 font-bold uppercase tracking-widest">
                                    {msg.role === 'user' ? 'You' : 'AI Tutor'}
                                </span>
                                <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-lg ${msg.role === 'user'
                                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-tr-md'
                                        : 'bg-zinc-800/80 border border-zinc-700/40 text-zinc-100 rounded-tl-md'
                                    }`}>
                                    {msg.content ? (
                                        <div className="whitespace-pre-wrap">{msg.content}</div>
                                    ) : (
                                        <div className="flex space-x-1.5 items-center h-5 px-2">
                                            <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                            <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                            <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Typing indicator */}
                    {isTyping && messages[messages.length - 1]?.content && (
                        <div className="flex items-center gap-2 text-zinc-500 text-xs pl-11">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>AI is thinking...</span>
                        </div>
                    )}
                </div>

                {/* Input area */}
                <div className="shrink-0 p-4 bg-zinc-900/60 backdrop-blur-xl border-t border-zinc-800/50">
                    <div className="relative flex items-center group max-w-full">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Ask a question or answer the tutor..."
                            disabled={isTyping}
                            className="w-full bg-zinc-800/60 border-zinc-700/50 h-12 pl-5 pr-14 text-sm rounded-xl text-white shadow-inner focus-visible:ring-purple-500 focus-visible:bg-zinc-800 transition-all group-hover:border-purple-500/30 placeholder:text-zinc-500"
                        />
                        <Button
                            size="icon"
                            onClick={handleSend}
                            disabled={isTyping || !input.trim()}
                            className="absolute right-1.5 h-9 w-9 rounded-lg bg-purple-600 hover:bg-purple-500 hover:scale-105 transition-all shadow-md disabled:opacity-30"
                        >
                            {isTyping ? <Loader2 className="w-4 h-4 text-white animate-spin" /> : <Send className="w-4 h-4 text-white" />}
                        </Button>
                    </div>
                    <p className="text-[10px] text-zinc-600 mt-2 text-center">
                        Powered by local Llama 3.2:1b · Offline-first · No data leaves your device
                    </p>
                </div>
            </div>
        </div>
    );
}
