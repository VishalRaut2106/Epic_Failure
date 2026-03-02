import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Volume2, VolumeX, Sparkles } from 'lucide-react';
import TalkingHead from './TalkingHead';
import { talkmateApi } from '../utils/talkmateApi';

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
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [speakText, setSpeakText] = useState<string | undefined>(undefined);
    const [ttsEnabled, setTtsEnabled] = useState(true);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    // Fetch chat history on mount
    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await talkmateApi.get(`/learn/history/${studentId}/${topic}`);
                if (res.data?.messages) {
                    setMessages(res.data.messages.map((m: any, i: number) => ({
                        id: `hist-${i}`,
                        role: m.role,
                        content: m.content,
                    })));
                }
            } catch (err) {
                console.error('Failed to fetch chat history:', err);
            }
        };
        fetchHistory();
    }, [studentId, topic]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage: Message = {
            id: `user-${Date.now()}`,
            role: 'user',
            content: input.trim(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await fetch('http://localhost:8000/api/learn/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: studentId,
                    topic,
                    message: userMessage.content,
                }),
            });

            if (!response.body) {
                throw new Error('No response body');
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullResponse = '';
            const assistantId = `assistant-${Date.now()}`;

            setMessages((prev) => [
                ...prev,
                { id: assistantId, role: 'assistant', content: '' },
            ]);

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                fullResponse += chunk;

                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantId ? { ...m, content: fullResponse } : m
                    )
                );
            }

            // Trigger TTS for the full response
            if (ttsEnabled && fullResponse.trim()) {
                setSpeakText(fullResponse.trim());
            }
        } catch (error) {
            console.error('Chat error:', error);
            setMessages((prev) => [
                ...prev,
                {
                    id: `error-${Date.now()}`,
                    role: 'assistant',
                    content: 'Sorry, I encountered an error. Please try again.',
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full relative">
            {/* Background 3D Avatar Area */}
            <div className="absolute inset-0 z-0">
                <TalkingHead textToSpeak={speakText} />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/70 to-transparent pointer-events-none" />
                <div className="absolute top-1/4 right-1/4 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[100px] mix-blend-screen pointer-events-none"></div>
            </div>

            {/* Chat overlay */}
            <div className="relative z-10 flex flex-col h-full">
                {/* TTS Toggle */}
                <div className="absolute top-6 right-6 z-20">
                    <button
                        onClick={() => setTtsEnabled(!ttsEnabled)}
                        className={`p-3 rounded-full backdrop-blur-2xl border transition-all duration-300 shadow-2xl group ${ttsEnabled
                            ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/30'
                            : 'bg-zinc-900/60 border-white/10 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/80'
                            }`}
                        title={ttsEnabled ? 'Disable voice' : 'Enable voice'}
                    >
                        {ttsEnabled ? (
                            <div className="relative">
                                <Volume2 className="w-5 h-5 relative z-10" />
                                <div className="absolute inset-0 bg-indigo-400 rounded-full blur-md opacity-40 group-hover:opacity-60 transition-opacity"></div>
                            </div>
                        ) : (
                            <VolumeX className="w-5 h-5" />
                        )}
                    </button>
                </div>

                {/* Messages */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 lg:px-12 py-24 space-y-6 custom-scrollbar">
                    {messages.length === 0 && !isLoading && (
                        <div className="flex flex-col items-center justify-center h-full space-y-5 opacity-80 mt-10">
                            <div className="relative group">
                                <div className="absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-30 group-hover:opacity-50 transition-opacity duration-1000 animate-pulse"></div>
                                <div className="w-20 h-20 rounded-3xl bg-zinc-900/60 backdrop-blur-xl border border-white/10 flex items-center justify-center relative shadow-2xl">
                                    <Sparkles className="w-8 h-8 text-indigo-400" />
                                </div>
                            </div>
                            <div className="text-center space-y-2">
                                <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-zinc-200 to-zinc-400 drop-shadow-md">
                                    Ready to learn <span className="text-indigo-400">{topic}</span>?
                                </h3>
                                <p className="text-zinc-500 text-sm max-w-sm mx-auto font-medium">
                                    I'm your personal AI tutor. Ask me anything, or type <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-zinc-300 font-mono text-xs text-nowrap">"Let's begin"</span> to start.
                                </p>
                            </div>
                        </div>
                    )}

                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} group max-w-4xl mx-auto`}>
                            {msg.role === 'assistant' && (
                                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shrink-0 mt-1 shadow-[0_0_15px_rgba(99,102,241,0.3)] border border-white/20">
                                    <Bot className="w-5 h-5 text-white" />
                                </div>
                            )}
                            <div
                                className={`max-w-[80%] rounded-3xl px-6 py-4 text-[15px] leading-relaxed relative ${msg.role === 'user'
                                    ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-tr-sm shadow-[0_4px_20px_rgba(79,70,229,0.3)] border border-indigo-400/30'
                                    : 'bg-zinc-900/80 backdrop-blur-xl text-zinc-200 border border-white/10 rounded-tl-sm shadow-[0_4px_30px_rgba(0,0,0,0.5)]'
                                    }`}
                            >
                                {msg.role === 'assistant' && (
                                    <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent rounded-3xl rounded-tl-sm pointer-events-none"></div>
                                )}
                                <p className="whitespace-pre-wrap relative z-10">{msg.content}</p>
                            </div>
                            {msg.role === 'user' && (
                                <div className="w-10 h-10 rounded-2xl bg-zinc-800/80 backdrop-blur-sm flex items-center justify-center shrink-0 mt-1 border border-white/10 shadow-lg">
                                    <User className="w-5 h-5 text-zinc-400 group-hover:text-zinc-300 transition-colors" />
                                </div>
                            )}
                        </div>
                    ))}

                    {isLoading && (
                        <div className="flex gap-4 max-w-4xl mx-auto">
                            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shrink-0 mt-1 shadow-[0_0_15px_rgba(99,102,241,0.3)] border border-white/20">
                                <Bot className="w-5 h-5 text-white" />
                            </div>
                            <div className="bg-zinc-900/80 backdrop-blur-xl rounded-3xl rounded-tl-sm px-6 py-4 border border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.5)] flex items-center gap-3">
                                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                                <span className="text-sm font-medium text-zinc-400 animate-pulse">Thinking...</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Input Area */}
                <div className="p-6 lg:p-8 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent pt-12">
                    <div className="relative max-w-3xl mx-auto group ring-1 ring-white/10 rounded-full hover:ring-indigo-500/50 transition-all duration-300 bg-zinc-900/60 backdrop-blur-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)]">
                        <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full blur opacity-0 group-focus-within:opacity-30 transition duration-500"></div>
                        <div className="relative flex items-center p-1.5">
                            <input
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                                placeholder={`Ask a question about ${topic}...`}
                                disabled={isLoading}
                                className="flex-1 bg-transparent text-white text-[15px] px-6 py-3.5 focus:outline-none placeholder-zinc-500 disabled:opacity-50"
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() || isLoading}
                                className="p-3.5 rounded-full bg-indigo-600 text-white hover:bg-indigo-500 hover:scale-105 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:hover:scale-100 transition-all shadow-lg ml-2"
                            >
                                <Send className="w-5 h-5 translate-x-[1px] translate-y-[-1px]" />
                            </button>
                        </div>
                    </div>
                    <div className="mt-3 text-center">
                        <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-600">The AI uses real-time 3D lipsync synthesis</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
