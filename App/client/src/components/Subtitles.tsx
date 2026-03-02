/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';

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

  // Auto-scroll to bottom when new subtitles appear
  useEffect(() => {
    subtitlesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [subtitles, currentText]);

  // Expose methods to parent components via window object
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
    <Card
      className={`bg-black/80 backdrop-blur-sm border-gray-700 ${className}`}
    >
      <div className="max-h-48 overflow-y-auto p-4 space-y-3">
        {subtitles.length === 0 && !currentText && (
          <div className="text-center text-gray-500 text-sm py-8">
            Subtitles will appear here...
          </div>
        )}

        {subtitles.map((entry) => (
          <div
            key={entry.id}
            className={`flex flex-col ${entry.type === 'user' ? 'items-end' : 'items-start'
              }`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${entry.type === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-white'
                }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold opacity-75">
                  {entry.type === 'user' ? '👤 You' : '🤖 AI'}
                </span>
                <span className="text-xs opacity-50">
                  {entry.timestamp.toLocaleTimeString()}
                </span>
              </div>
              <p className="text-sm leading-relaxed">{entry.text}</p>
            </div>
          </div>
        ))}

        {currentText && (
          <div
            className={`flex flex-col ${currentSpeaker === 'user' ? 'items-end' : 'items-start'
              }`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 animate-pulse ${currentSpeaker === 'user'
                  ? 'bg-blue-600/70 text-white'
                  : 'bg-gray-700/70 text-white'
                }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold opacity-75">
                  {currentSpeaker === 'user' ? '👤 You' : '🤖 AI'}
                </span>
                <span className="text-xs opacity-50">Speaking...</span>
              </div>
              <p className="text-sm leading-relaxed">{currentText}</p>
            </div>
          </div>
        )}

        <div ref={subtitlesEndRef} />
      </div>
    </Card>
  );
};

export default Subtitles;
