import { useState } from 'react';
import { WebSocketProvider } from '../contexts/WebSocketContext';
import VoiceActivityDetector from '../components/VoiceActivityDetector';
import TalkingHead from '../components/TalkingHead';
import { CameraToggleButton } from '../components/CameraStream';
import Subtitles from '../components/Subtitles';
import ChatSidebar from '../components/ChatSidebar';
import { useNavigate } from 'react-router-dom';

function TalkMateContent() {
    const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
    const navigate = useNavigate();

    return (
        <main className="flex h-screen w-full bg-zinc-950 overflow-hidden font-sans">
            {/* Left Column: Video & Controls */}
            <div className="flex-1 flex flex-col h-full relative z-0 shadow-[20px_0_40px_rgba(0,0,0,0.5)] overflow-hidden">

                {/* Decorative ambient background glows behind everything */}
                <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen"></div>
                <div className="absolute bottom-1/4 -right-32 w-[500px] h-[500px] bg-pink-600/10 rounded-full blur-[120px] pointer-events-none mix-blend-screen"></div>

                {/* Header */}
                <div className="absolute top-0 left-0 w-full p-6 z-20 flex justify-between items-center pointer-events-none">
                    <div className="flex items-center gap-4 bg-zinc-950/40 backdrop-blur-xl px-5 py-3 rounded-2xl border border-white/5 shadow-2xl">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.4)] relative overflow-hidden">
                            <div className="absolute inset-0 bg-white/20 blur-md transform -skew-x-12 translate-x-full animate-[shimmer_2s_infinite]"></div>
                            <span className="text-white font-black text-2xl drop-shadow-lg">T</span>
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400 tracking-tight drop-shadow-md">TalkMate AI</h1>
                            <p className="text-xs text-indigo-300 font-medium tracking-widest uppercase mt-0.5">Voice Assistant</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 bg-zinc-900/60 backdrop-blur-xl px-5 py-2.5 rounded-full border border-white/10 pointer-events-auto shadow-[0_4px_30px_rgba(0,0,0,0.5)] transition-all hover:bg-zinc-800/80">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.9)]"></span>
                        </span>
                        <span className="text-zinc-200 text-xs font-bold tracking-widest uppercase">System Online</span>
                    </div>
                </div>

                {/* Main Stage */}
                <div className="flex-1 w-full relative">
                    {/* Avatar Container */}
                    <div className="absolute inset-0 bg-zinc-950 overflow-hidden flex flex-col justify-end">
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-zinc-950/90 z-10 pointer-events-none"></div>

                        <div className="absolute inset-0 z-0 flex items-center justify-center mix-blend-screen opacity-90">
                            <TalkingHead cameraStream={cameraStream} />
                        </div>

                        {/* Dashboard Camera Output */}
                        <div className={`absolute top-6 right-6 z-30 w-56 h-40 rounded-3xl overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.5)] bg-zinc-900/80 backdrop-blur-md transition-all duration-500 group border ${cameraStream ? 'border-indigo-500/50 shadow-[0_0_30px_rgba(99,102,241,0.2)]' : 'border-white/10'}`}>
                            {cameraStream ? (
                                <>
                                    <video
                                        autoPlay
                                        playsInline
                                        muted
                                        ref={video => { if (video) video.srcObject = cameraStream }}
                                        className="w-full h-full object-cover transform scale-x-[-1] transition-transform duration-700 hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                                    <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/40 backdrop-blur-md border border-white/10">
                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.8)]"></span>
                                        <span className="text-[9px] font-bold text-white tracking-wider uppercase">Live</span>
                                    </div>
                                </>
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 bg-zinc-950/80">
                                    <div className="w-10 h-10 rounded-full bg-zinc-800/50 flex items-center justify-center mb-2 border border-white/5 relative overflow-hidden">
                                        <div className="absolute w-full h-[1.5px] bg-red-500/80 rotate-45 shadow-[0_0_5px_rgba(239,68,68,0.8)]" />
                                    </div>
                                    <span className="text-[10px] font-bold tracking-widest uppercase">Camera Off</span>
                                </div>
                            )}
                        </div>

                        {/* Subtitles Overlay */}
                        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 w-11/12 max-w-4xl z-30 pointer-events-none transition-all">
                            <Subtitles />
                        </div>

                        {/* Floating Controls Bar */}
                        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 flex justify-center items-center gap-6 pointer-events-auto">
                            <div className="flex items-center gap-4 bg-zinc-900/80 backdrop-blur-3xl px-3 py-2.5 rounded-full border border-white/10 shadow-[0_15px_50px_rgba(0,0,0,0.8)] relative overflow-hidden group hover:border-white/20 transition-all">
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 pointer-events-none transition-opacity group-hover:opacity-100 opacity-50"></div>
                                <VoiceActivityDetector cameraStream={cameraStream} />
                                <div className="w-px h-8 bg-white/10"></div>
                                <CameraToggleButton onStreamChange={setCameraStream} />
                            </div>
                        </div>

                        {/* Gradient mask at the bottom to blend controls gracefully */}
                        <div className="absolute bottom-0 left-0 w-full h-48 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent pointer-events-none z-20"></div>
                    </div>
                </div>
            </div>

            {/* Right Column: Chat Sidebar */}
            <div className="w-[420px] shrink-0 h-full relative z-10 flex flex-col bg-zinc-950 border-l border-white/5">
                <ChatSidebar onLearnClick={() => navigate('/learn-ai')} />
            </div>
        </main>
    );
}

export default function TalkMate() {
    return (
        <WebSocketProvider>
            <TalkMateContent />
        </WebSocketProvider>
    );
}
