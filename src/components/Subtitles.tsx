/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useEffect, useRef } from 'react';

interface SubtitleEntry {
    id: string;
    type: 'user' | 'ai';
    text: string;
    timestamp: Date;
}

interface SubtitlesProps {
    className?: string;
}

export const Subtitles: React.FC<SubtitlesProps> = ({ className = '' }) => {
    const [subtitles, setSubtitles] = useState<SubtitleEntry[]>([]);
    const [currentText, setCurrentText] = useState<string>('');
    const [currentSpeaker, setCurrentSpeaker] = useState<'user' | 'ai' | null>(
        null
    );
    const subtitlesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        subtitlesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [subtitles, currentText]);

    useEffect(() => {
        (window as any).addUserSubtitle = (text: string) => {
            const entry: SubtitleEntry = {
                id: Date.now().toString(),
                type: 'user',
                text: text,
                timestamp: new Date()
            };
            setSubtitles((prev) => [...prev, entry]);
            setCurrentText('');
            setCurrentSpeaker(null);
        };

        (window as any).addAISubtitle = (text: string) => {
            const entry: SubtitleEntry = {
                id: Date.now().toString(),
                type: 'ai',
                text: text,
                timestamp: new Date()
            };
            setSubtitles((prev) => [...prev, entry]);
            setCurrentText('');
            setCurrentSpeaker(null);
        };

        (window as any).setCurrentSubtitle = (
            text: string,
            speaker: 'user' | 'ai'
        ) => {
            setCurrentText(text);
            setCurrentSpeaker(speaker);
        };

        (window as any).clearSubtitles = () => {
            setSubtitles([]);
            setCurrentText('');
            setCurrentSpeaker(null);
        };

        return () => {
            delete (window as any).addUserSubtitle;
            delete (window as any).addAISubtitle;
            delete (window as any).setCurrentSubtitle;
            delete (window as any).clearSubtitles;
        };
    }, []);

    return (
        <div
            className={`w-full max-w-4xl mx-auto rounded-2xl ${className}`}
        >
            <div className="max-h-56 overflow-y-auto p-4 space-y-4 custom-scrollbar flex flex-col justify-end">
                {subtitles.length === 0 && !currentText && (
                    <div className="text-center bg-zinc-900/60 backdrop-blur-md border border-white/10 px-6 py-3 rounded-full mx-auto inline-block text-zinc-400 text-sm font-medium tracking-wide shadow-lg">
                        Transcription will appear here...
                    </div>
                )}

                {subtitles.map((entry) => (
                    <div
                        key={entry.id}
                        className={`flex flex-col w-full ${entry.type === 'user' ? 'items-end' : 'items-start'
                            }`}
                    >
                        <div
                            className={`max-w-[85%] rounded-2xl px-5 py-3 border backdrop-blur-xl shadow-xl transition-all ${entry.type === 'user'
                                ? 'bg-indigo-600/30 border-indigo-400/30 text-indigo-50 rounded-br-sm'
                                : 'bg-zinc-800/70 border-white/10 text-zinc-100 rounded-bl-sm'
                                }`}
                        >
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[10px] uppercase font-bold tracking-widest ${entry.type === 'user' ? 'text-indigo-300' : 'text-zinc-400'}`}>
                                    {entry.type === 'user' ? 'You' : 'TalkMate'}
                                </span>
                                <span className="text-[10px] opacity-50 font-medium">
                                    {entry.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                            <p className="text-[15px] leading-relaxed tracking-wide drop-shadow-sm font-medium text-left">{entry.text}</p>
                        </div>
                    </div>
                ))}

                {currentText && (
                    <div
                        className={`flex flex-col w-full ${currentSpeaker === 'user' ? 'items-end' : 'items-start'
                            }`}
                    >
                        <div
                            className={`max-w-[85%] rounded-2xl px-5 py-3 border backdrop-blur-xl shadow-xl animate-pulse ${currentSpeaker === 'user'
                                ? 'bg-indigo-600/20 border-indigo-400/20 text-indigo-100 rounded-br-sm'
                                : 'bg-zinc-800/50 border-white/5 text-zinc-300 rounded-bl-sm'
                                }`}
                        >
                            <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[10px] uppercase font-bold tracking-widest ${currentSpeaker === 'user' ? 'text-indigo-400' : 'text-zinc-500'}`}>
                                    {currentSpeaker === 'user' ? 'You' : 'TalkMate'}
                                </span>
                                <span className="text-[10px] opacity-50 font-medium flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                                    Speaking
                                </span>
                            </div>
                            <p className="text-[15px] leading-relaxed tracking-wide drop-shadow-sm font-medium text-left">{currentText}</p>
                        </div>
                    </div>
                )}

                <div ref={subtitlesEndRef} />
            </div>
        </div>
    );
};

export default Subtitles;
