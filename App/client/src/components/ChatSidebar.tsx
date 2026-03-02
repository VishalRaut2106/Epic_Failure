'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useWebSocketContext } from '@/contexts/WebSocketContext';
import { Bot, User, MessageCircle, Send, StopCircle, Mic, BookOpen } from 'lucide-react';
import { useStudentStore } from '@/store/useStudentStore';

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
        <div className="flex flex-col h-full bg-white/50 backdrop-blur-md border-l border-gray-200/50 shadow-xl overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white/80 shrink-0">
                <div className="flex items-center space-x-2">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-full">
                        <MessageCircle size={18} />
                    </div>
                    <div>
                        <h2 className="font-semibold text-gray-800 text-sm">Interactive Coach</h2>
                        <p className="text-xs text-green-500 font-medium flex items-center gap-1">
                            {isConnected ? (
                                <>
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                                    Live Transcription & Chat
                                </>
                            ) : (
                                <>
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                    <span className="text-red-500">Disconnected</span>
                                </>
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onLearnClick}
                        title="Student & Learn"
                        className="flex items-center gap-1.5 text-purple-600 hover:text-white px-3 py-1.5 rounded-full hover:bg-purple-600 transition-colors border border-purple-200"
                    >
                        <BookOpen size={16} />
                        <span className="text-xs font-semibold">Learn</span>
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
                        className="flex items-center gap-1.5 text-red-500 hover:text-white px-3 py-1.5 rounded-full hover:bg-red-500 transition-colors border border-red-100"
                    >
                        <StopCircle size={16} />
                        <span className="text-xs font-semibold">Stop</span>
                    </button>
                </div>
            </div>

            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
            >
                {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-60">
                        <Bot size={48} className="text-gray-300" />
                        <div>
                            <p className="text-sm font-medium text-gray-500">No messages yet</p>
                            <p className="text-xs text-gray-400">Speak into your microphone or type a message below to start the conversation.</p>
                        </div>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                                } animate-in fade-in slide-in-from-bottom-2 duration-300`}
                        >
                            <div
                                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${msg.role === 'user'
                                    ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white'
                                    : 'bg-gradient-to-br from-purple-500 to-pink-500 text-white'
                                    }`}
                            >
                                {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                            </div>
                            <div
                                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-sm ${msg.role === 'user'
                                    ? 'bg-blue-600 text-white rounded-tr-sm'
                                    : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
                                    }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-[10px] uppercase tracking-wider font-semibold ${msg.role === 'user' ? 'text-blue-200' : 'text-purple-500'
                                        }`}>
                                        {msg.role === 'user' ? 'You' : 'AI Coach'}
                                    </span>
                                    <span className={`text-[10px] ${msg.role === 'user' ? 'text-blue-300' : 'text-gray-400'
                                        }`}>
                                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <p className="leading-relaxed">{msg.text}</p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="p-4 bg-white/80 border-t border-gray-100 shrink-0">
                <form onSubmit={handleSendMessage} className="relative flex items-center">
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Type a message..."
                        disabled={!isConnected}
                        className="w-full bg-gray-50 border border-gray-200 text-gray-800 text-sm rounded-full pl-4 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <button
                        type="submit"
                        disabled={!inputText.trim() || !isConnected}
                        className="absolute right-2 p-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
                    >
                        <Send size={16} className={inputText.trim() ? "translate-x-[1px]" : ""} />
                    </button>
                </form>
                <div className="mt-2 text-center text-[10px] text-gray-400 flex justify-center items-center gap-1.5">
                    <Mic size={12} className="text-gray-300" />
                    <span>or use the Voice Activity pad to speak naturally</span>
                </div>
            </div>
        </div>
    );
}
