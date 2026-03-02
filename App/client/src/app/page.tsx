'use client';

import { useState } from 'react';
import VoiceActivityDetector from '@/components/VoiceActivityDetector';
import TalkingHead from '@/components/TalkingHead';
import { CameraToggleButton } from '@/components/CameraStream';
import Subtitles from '@/components/Subtitles';
import ChatSidebar from '@/components/ChatSidebar';
import AIChatTutor from '@/components/AIChatTutor';
import { useStudentStore } from '@/store/useStudentStore';
import { api } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Brain, Sparkles, LogOut, X, BookOpen, CheckCircle2 } from 'lucide-react';

export default function Home() {
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [learnMode, setLearnMode] = useState(false);

  // Student store
  const { profile, activeTopic, roadmap, setProfile, setActiveTopic, setRoadmap, clearSession } = useStudentStore();

  // Profile + Topic form state
  const [name, setName] = useState('');
  const [skill, setSkill] = useState('Beginner');
  const [style, setStyle] = useState('Visual');
  const [topicInput, setTopicInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateProfile = async () => {
    if (!name.trim()) return;
    setLoading(true);
    const student_id = `std_${Date.now()}`;
    const newProfile = { student_id, name, skill_level: skill, learning_style: style, goals: [] };
    try {
      await api.post('/learn/profile', newProfile);
      setProfile(newProfile);
    } catch (error) {
      console.error('Failed to create profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateRoadmap = async () => {
    if (!topicInput.trim() || !profile) return;
    setLoading(true);
    setActiveTopic(topicInput);
    try {
      const response = await api.post('/learn/roadmap', {
        student_id: profile.student_id,
        topic: topicInput
      });
      if (response.data && response.data.roadmap) {
        setRoadmap(response.data.roadmap);
      }
    } catch (error) {
      console.error('Failed to generate roadmap', error);
      setRoadmap([
        { module: "Introduction", subtopics: ["Basics", "Core Concepts"], duration: "1 Hour" },
        { module: "Deep Dive", subtopics: ["Advanced Topics", "Practice"], duration: "2 Hours" }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleExitLearnMode = () => {
    setLearnMode(false);
  };

  // Calculate completion percentage from roadmap
  const roadmapArray = Array.isArray(roadmap) ? roadmap : [];
  const completionPercent = roadmapArray.length > 0
    ? Math.min(100, Math.round((roadmapArray.filter((r: any) => r.completed).length / roadmapArray.length) * 100) || 0)
    : 0;

  // ─── LEARN MODE: Full-screen 3D Avatar AI Teacher ────────────────
  if (learnMode) {
    // Step 1: No profile yet → show setup overlay
    if (!profile) {
      return (
        <div className="relative flex h-screen w-full bg-zinc-950 text-white font-sans overflow-hidden">
          {/* 3D Avatar Background */}
          <div className="absolute inset-0 z-0">
            <TalkingHead />
            <div className="absolute inset-0 bg-zinc-950/70 backdrop-blur-sm" />
          </div>

          {/* Profile Setup Card */}
          <div className="relative z-10 flex items-center justify-center w-full h-full">
            <Card className="w-full max-w-md bg-zinc-900/90 backdrop-blur-xl border-zinc-800 shadow-2xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-2xl text-white">
                    <Brain className="w-6 h-6 text-purple-500" /> AI Tutor Setup
                  </CardTitle>
                  <button onClick={handleExitLearnMode} className="text-zinc-400 hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <CardDescription className="text-zinc-400">Create your offline-first student profile.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-zinc-300">Your Name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-300">Skill Level</Label>
                  <Select value={skill} onValueChange={setSkill}>
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white"><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                      <SelectItem value="Beginner">Beginner</SelectItem>
                      <SelectItem value="Intermediate">Intermediate</SelectItem>
                      <SelectItem value="Advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-300">Learning Style</Label>
                  <Select value={style} onValueChange={setStyle}>
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white"><SelectValue placeholder="Select style" /></SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                      <SelectItem value="Visual">Visual (Diagrams & Examples)</SelectItem>
                      <SelectItem value="Theoretical">Theoretical (Concepts & Texts)</SelectItem>
                      <SelectItem value="Practical">Practical (Hands-on & Code)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" onClick={handleCreateProfile} disabled={loading || !name}>
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Start Learning"}
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      );
    }

    // Step 2: Profile ready but no topic/roadmap → topic selection
    if (!roadmap || !activeTopic) {
      return (
        <div className="relative flex flex-col h-screen w-full bg-zinc-950 text-white font-sans overflow-hidden">
          {/* 3D Avatar Background */}
          <div className="absolute inset-0 z-0">
            <TalkingHead />
            <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-[2px]" />
          </div>

          {/* Topic selection overlay */}
          <div className="relative z-10 flex flex-col items-center justify-center flex-1 px-6">
            {/* Exit button */}
            <button onClick={handleExitLearnMode} className="absolute top-6 right-6 text-zinc-400 hover:text-white bg-zinc-900/50 backdrop-blur-md rounded-full p-2 border border-white/10 transition-all hover:bg-zinc-800/80">
              <X className="w-5 h-5" />
            </button>

            <div className="w-full max-w-2xl text-center space-y-8">
              <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 px-4 py-2 rounded-full text-purple-400 text-sm font-medium">
                <Brain className="w-4 h-4" /> Welcome back, {profile.name}
              </div>
              <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                What do you want to learn today?
              </h2>
              <p className="text-zinc-400 text-lg">
                Enter any topic. The AI will generate a personalized roadmap and teach you with lip-synced 3D explanations.
              </p>

              <div className="flex max-w-md mx-auto items-center gap-2">
                <Input
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="e.g., Quantum Physics, Next.js, Photosynthesis..."
                  className="bg-zinc-900/80 border-zinc-700 text-white text-lg h-14 px-4 rounded-full shadow-inner focus-visible:ring-purple-500"
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerateRoadmap()}
                />
                <Button
                  onClick={handleGenerateRoadmap}
                  disabled={loading || !topicInput}
                  className="h-14 w-14 rounded-full bg-purple-600 hover:bg-purple-500 shrink-0"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin text-white" /> : <Sparkles className="w-5 h-5 text-white" />}
                </Button>
              </div>
              {loading && (
                <p className="text-sm text-purple-400 animate-pulse pt-4">Generating a personalized curriculum using Llama3.2:1b...</p>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Step 3: Full 3D Avatar AI Teacher with Roadmap Timeline + Completion Score
    return (
      <div className="flex h-screen w-full bg-zinc-950 font-sans overflow-hidden relative">
        {/* Top bar overlay */}
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center z-50 bg-gradient-to-b from-zinc-950/90 to-transparent">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-zinc-900/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/5">
              <Brain className="text-purple-400 w-4 h-4" />
              <span className="text-zinc-200 text-sm font-medium">{activeTopic}</span>
            </div>

            {/* Completion Score Badge */}
            <div className="flex items-center gap-2 bg-zinc-900/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/5">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              <span className="text-green-400 text-sm font-bold">{completionPercent}%</span>
              <span className="text-zinc-400 text-xs">Complete</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => { clearSession(); handleExitLearnMode(); }} className="text-zinc-400 hover:text-white bg-zinc-900/40 hover:bg-zinc-800/80 backdrop-blur-md rounded-full shadow-lg border border-white/5">
              <LogOut className="w-4 h-4 mr-2" /> Stop Learning
            </Button>
          </div>
        </div>

        {/* Left Sidebar: Roadmap Timeline */}
        <div className="w-[260px] shrink-0 h-full z-40 flex flex-col pt-16 pb-4">
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1 custom-scrollbar">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4 px-2">Course Roadmap</h3>
            {roadmapArray.map((item: any, index: number) => (
              <div key={index} className="flex items-start gap-3 group">
                {/* Timeline line + dot */}
                <div className="flex flex-col items-center shrink-0">
                  <div className={`w-3 h-3 rounded-full border-2 mt-1 ${item.completed
                    ? 'bg-green-500 border-green-400 shadow-[0_0_8px_rgba(34,197,94,0.6)]'
                    : index === 0 ? 'bg-purple-500 border-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.6)]' : 'bg-zinc-700 border-zinc-600'
                    }`} />
                  {index < roadmapArray.length - 1 && (
                    <div className={`w-0.5 flex-1 min-h-[40px] ${item.completed ? 'bg-green-500/40' : 'bg-zinc-800'}`} />
                  )}
                </div>
                {/* Module label */}
                <div className="flex-1 pb-4">
                  <p className={`text-sm font-semibold leading-tight ${item.completed ? 'text-green-400' : index === 0 ? 'text-white' : 'text-zinc-400'}`}>
                    {item.module}
                  </p>
                  {item.duration && <span className="text-[10px] text-zinc-500 mt-0.5 block">{item.duration}</span>}
                  {item.subtopics && (
                    <div className="mt-1 space-y-0.5">
                      {item.subtopics.map((sub: string, si: number) => (
                        <p key={si} className="text-[11px] text-zinc-500 pl-2 border-l border-zinc-800">
                          {sub}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Completion bar at bottom */}
          <div className="px-4 pt-3 border-t border-zinc-800/50">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-1.5">
              <span>Progress</span>
              <span className="text-green-400 font-bold">{completionPercent}%</span>
            </div>
            <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-purple-500 to-green-500 rounded-full transition-all duration-500" style={{ width: `${completionPercent}%` }} />
            </div>
          </div>
        </div>

        {/* Main: Full-screen 3D Avatar + Chat */}
        <div className="flex-1 h-full relative flex flex-col">
          <AIChatTutor studentId={profile.student_id} topic={activeTopic} />
        </div>
      </div>
    );
  }

  // ─── DEFAULT MODE: Standard TalkMate AI Voice Chat ────────────────
  return (
    <main className="flex h-screen w-full bg-zinc-50 overflow-hidden font-sans">
      {/* Left Column: Video & Controls */}
      <div className="flex-1 flex flex-col h-full bg-zinc-900 border-r border-zinc-800 relative z-0 shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="absolute top-0 left-0 w-full p-6 z-20 flex justify-between items-center pointer-events-none">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-lg">T</span>
            </div>
            {/* <h1 className="text-xl font-bold text-white tracking-wide drop-shadow-md">TalkMate AI</h1> */}
          </div>
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 pointer-events-auto shadow-lg">
            <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)] animate-pulse"></span>
            <span className="text-white text-xs font-semibold tracking-wide uppercase">System Online</span>
          </div>
        </div>

        {/* Main Stage */}
        <div className="flex-1 w-full relative">
          {/* Avatar Container */}
          <div className="absolute inset-0 bg-zinc-950 overflow-hidden flex flex-col justify-end">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-zinc-950/90 z-10 pointer-events-none"></div>

            <div className="absolute inset-0 z-0 flex items-center justify-center">
              <TalkingHead cameraStream={cameraStream} />
            </div>

            {/* Dashboard Camera Output */}
            <div className="absolute top-6 right-6 z-30 w-48 h-36 rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl bg-black transition-all">
              {cameraStream ? (
                <video
                  autoPlay
                  playsInline
                  muted
                  ref={video => { if (video) video.srcObject = cameraStream }}
                  className="w-full h-full object-cover transform scale-x-[-1]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/50 bg-zinc-900">
                  <span className="text-xs font-semibold">Camera Off</span>
                </div>
              )}
            </div>

            {/* Subtitles Overlay */}
            <div className="absolute bottom-32 left-1/2 -translate-x-1/2 w-10/12 z-20 pointer-events-none">
              <div className="w-full text-center drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]">
                <Subtitles />
              </div>
            </div>

            {/* Floating Controls Bar */}
            <div className="relative z-30 w-full p-8 flex justify-center items-end gap-6 bg-gradient-to-t from-black/60 to-transparent">
              <div className="flex items-center gap-4 bg-white/10 backdrop-blur-xl p-3 rounded-full border border-white/20 shadow-2xl">
                <VoiceActivityDetector cameraStream={cameraStream} />
                <div className="w-px h-8 bg-white/20"></div>
                <CameraToggleButton onStreamChange={setCameraStream} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Chat Sidebar (with Learn button callback) */}
      <div className="w-[420px] shrink-0 h-full relative z-10 flex flex-col bg-slate-50 shadow-[-10px_0_30px_-15px_rgba(0,0,0,0.1)]">
        <ChatSidebar onLearnClick={() => setLearnMode(true)} />
      </div>
    </main>
  );
}
