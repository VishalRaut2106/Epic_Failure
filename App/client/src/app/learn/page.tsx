'use client';

import { useState } from 'react';
import { useStudentStore } from '@/store/useStudentStore';
import { api } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, BookOpen, Brain, Sparkles, LogOut, LayoutList } from 'lucide-react';
import RoadmapView from '@/components/RoadmapView';
import AIChatTutor from '@/components/AIChatTutor';

export default function LearnPage() {
    const { profile, activeTopic, roadmap, setProfile, setActiveTopic, setRoadmap, clearSession } = useStudentStore();
    const [loading, setLoading] = useState(false);

    // Profile Setup Form State
    const [name, setName] = useState('');
    const [skill, setSkill] = useState('Beginner');
    const [style, setStyle] = useState('Visual');

    // Topic Selection State
    const [topicInput, setTopicInput] = useState('');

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
            // Fallback dummy data if Ollama is slow or fails
            setRoadmap([
                { module: "Introduction", subtopics: ["Basics", "Core Concepts"], duration: "1 Hour" }
            ]);
        } finally {
            setLoading(false);
        }
    };

    // 1. Profile Setup View
    if (!profile) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-zinc-950 text-white font-sans p-4">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1),transparent)] pointer-events-none" />
                <Card className="w-full max-w-md bg-zinc-900 border-zinc-800 shadow-2xl z-10">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-2xl text-white">
                            <Brain className="w-6 h-6 text-purple-500" /> AI Tutor Setup
                        </CardTitle>
                        <CardDescription className="text-zinc-400">Create your local, offline-first student profile.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-zinc-300">Your Name</Label>
                            <Input
                                value={name} onChange={(e) => setName(e.target.value)}
                                placeholder="John Doe"
                                className="bg-zinc-800 border-zinc-700 text-white"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-zinc-300">Current Skill Level</Label>
                            <Select value={skill} onValueChange={setSkill}>
                                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                                    <SelectValue placeholder="Select level" />
                                </SelectTrigger>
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
                                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                                    <SelectValue placeholder="Select style" />
                                </SelectTrigger>
                                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                                    <SelectItem value="Visual">Visual (Diagrams & Examples)</SelectItem>
                                    <SelectItem value="Theoretical">Theoretical (Concepts & Texts)</SelectItem>
                                    <SelectItem value="Practical">Practical (Hands-on & Code)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white transition-all shadow-lg"
                            onClick={handleCreateProfile}
                            disabled={loading || !name}
                        >
                            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Start Learning"}
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    // 2. Dashboard View (Pick a topic)
    if (!roadmap || !activeTopic) {
        return (
            <div className="flex flex-col h-screen w-full bg-zinc-950 text-white font-sans">
                <header className="flex justify-between items-center p-6 border-b border-white/10 bg-zinc-900/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center">
                            <BookOpen className="text-white w-5 h-5" />
                        </div>
                        <h1 className="text-xl font-bold tracking-wide">Student Dashboard</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-zinc-400">Welcome, <span className="text-white font-semibold">{profile.name}</span></span>
                    </div>
                </header>

                <main className="flex-1 flex items-center justify-center p-6 relative">
                    <div className="w-full max-w-2xl text-center space-y-8 z-10">
                        <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                            What do you want to learn today?
                        </h2>
                        <p className="text-zinc-400 text-lg">
                            Enter any topic, concept, or skill. The AI will generate a personalized roadmap and act as your dedicated local tutor.
                        </p>

                        <div className="flex max-w-md mx-auto items-center gap-2">
                            <Input
                                value={topicInput}
                                onChange={(e) => setTopicInput(e.target.value)}
                                placeholder="e.g., Quantum Physics, Next.js Routing, Photosynthesis..."
                                className="bg-zinc-900 border-zinc-700 text-white text-lg h-14 px-4 rounded-full shadow-inner focus-visible:ring-purple-500"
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

                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-purple-900/20 to-transparent pointer-events-none" />
                </main>
            </div>
        );
    }

    // 3. Learning View (Unified 3D Avatar + Chat)
    return (
        <div className="flex h-screen w-full bg-zinc-950 font-sans overflow-hidden relative">

            {/* Minimal Header overlay to allow quitting */}
            <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center z-50 bg-gradient-to-b from-zinc-950/80 to-transparent pointer-events-auto">
                <div className="flex items-center gap-2 bg-zinc-900/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/5">
                    <Brain className="text-purple-400 w-4 h-4" />
                    <span className="text-zinc-200 text-sm font-medium">{activeTopic}</span>
                </div>

                <Button variant="ghost" size="sm" onClick={clearSession} className="text-zinc-400 hover:text-white bg-zinc-900/40 hover:bg-zinc-800/80 backdrop-blur-md rounded-full shadow-lg border border-white/5">
                    <LogOut className="w-4 h-4 mr-2" /> Stop Learning
                </Button>
            </div>

            {/* Main Fullscreen Chat Area */}
            <div className="flex-1 h-full relative flex flex-col w-full">
                <AIChatTutor studentId={profile.student_id} topic={activeTopic} />
            </div>
        </div>
    );
}
