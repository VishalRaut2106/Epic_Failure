import { useState, useEffect } from 'react';
import { WebSocketProvider } from '../contexts/WebSocketContext';
import TalkingHead from '../components/TalkingHead';
import AIChatTutor from '../components/AIChatTutor';
import { useStudentStore } from '../utils/useStudentStore';
import { talkmateApi } from '../utils/talkmateApi';
import { Loader2, Brain, Sparkles, LogOut, CheckCircle2, History, Settings, X } from 'lucide-react';

function LearnAIContent() {
    // Student store
    const { profile, activeTopic, roadmap, setProfile, setActiveTopic, setRoadmap, markModuleComplete, clearSession } = useStudentStore();

    // Profile + Topic form state
    const [name, setName] = useState('');
    const [skill, setSkill] = useState('Beginner');
    const [style, setStyle] = useState('Visual');
    const [topicInput, setTopicInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [learningHistory, setLearningHistory] = useState<any[]>([]);

    // Dashboard Modal State
    const [showDashboard, setShowDashboard] = useState(false);
    const [editSkill, setEditSkill] = useState('Beginner');
    const [editStyle, setEditStyle] = useState('Visual');
    const [updatingProfile, setUpdatingProfile] = useState(false);

    // Sync edit state when profile loads
    useEffect(() => {
        if (profile) {
            setEditSkill(profile.skill_level);
            setEditStyle(profile.learning_style);
        }
    }, [profile]);

    // Fetch history
    useEffect(() => {
        if (profile) {
            talkmateApi.get(`/learn/completed/${profile.student_id}`)
                .then(res => setLearningHistory(res.data.completed_topics || []))
                .catch(err => console.error("Failed to fetch learning history:", err));
        }
    }, [profile]);

    const handleCreateProfile = async () => {
        if (!name.trim()) return;
        setLoading(true);
        const student_id = `std_${Date.now()}`;
        const newProfile = { student_id, name, skill_level: skill, learning_style: style, goals: [] };
        try {
            await talkmateApi.post('/learn/profile', newProfile);
            setProfile(newProfile);
        } catch (error) {
            console.error('Failed to create profile:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateProfile = async () => {
        if (!profile) return;
        setUpdatingProfile(true);
        const updatedProfile = { ...profile, skill_level: editSkill, learning_style: editStyle };
        try {
            await talkmateApi.post('/learn/profile', updatedProfile);
            setProfile(updatedProfile);
            setShowDashboard(false);
        } catch (error) {
            console.error('Failed to update profile:', error);
        } finally {
            setUpdatingProfile(false);
        }
    };

    const handleGenerateRoadmap = async () => {
        if (!topicInput.trim() || !profile) return;
        setLoading(true);
        setActiveTopic(topicInput);
        try {
            const response = await talkmateApi.post('/learn/roadmap', {
                student_id: profile.student_id,
                topic: topicInput
            });
            if (response.data && response.data.roadmap) {
                setRoadmap(response.data.roadmap);
            }
        } catch (error) {
            console.error('Failed to generate roadmap', error);
            // Fallback for demo purposes
            setRoadmap([
                { module: "Introduction to " + topicInput, subtopics: ["Core Concepts", "Fundamentals"], duration: "1 Hour" },
                { module: "Deep Dive", subtopics: ["Advanced Applications", "Practical Examples"], duration: "2 Hours" }
            ]);
        } finally {
            setLoading(false);
        }
    };

    const roadmapArray = Array.isArray(roadmap) ? roadmap : [];
    const completionPercent = roadmapArray.length > 0
        ? Math.min(100, Math.round((roadmapArray.filter((r: any) => r.completed).length / roadmapArray.length) * 100) || 0)
        : 0;

    // Save completion to history when 100% is reached
    useEffect(() => {
        if (profile && activeTopic && completionPercent === 100) {
            talkmateApi.post('/learn/completed', {
                student_id: profile.student_id,
                topic: activeTopic
            }).catch(console.error);
        }
    }, [completionPercent, profile, activeTopic]);
    // Step 1: Profile Setup Overlay
    if (!profile) {
        return (
            <div className="relative flex h-screen w-full bg-zinc-950 text-white font-sans overflow-hidden">
                {/* 3D Avatar Background with glowing ambient light */}
                <div className="absolute inset-0 z-0">
                    <TalkingHead />
                    <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-xl" />
                    <div className="absolute top-1/4 -left-1/4 w-[800px] h-[800px] bg-purple-600/20 rounded-full blur-[120px] mix-blend-screen pointer-events-none"></div>
                    <div className="absolute bottom-1/4 -right-1/4 w-[800px] h-[800px] bg-indigo-600/20 rounded-full blur-[120px] mix-blend-screen pointer-events-none"></div>
                </div>

                {/* Profile Setup Card */}
                <div className="relative z-10 flex items-center justify-center w-full h-full p-4">
                    <div className="w-full max-w-md bg-zinc-900/60 backdrop-blur-2xl border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-3xl overflow-hidden relative group">
                        <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none transition-opacity opacity-50"></div>

                        <div className="p-8 border-b border-white/5 relative z-10">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-2.5 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-500 shadow-[0_0_20px_rgba(168,85,247,0.4)]">
                                    <Brain className="w-6 h-6 text-white" />
                                </div>
                                <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400">
                                    AI Tutor Setup
                                </h2>
                            </div>
                            <p className="text-zinc-400 text-sm mt-1 leading-relaxed">Let's personalize your learning experience. The 3D avatar adapts to your skill level.</p>
                        </div>

                        <div className="p-8 space-y-6 relative z-10 bg-zinc-950/20">
                            <div className="space-y-2">
                                <label className="text-zinc-300 text-xs font-bold uppercase tracking-widest pl-1">Your Name</label>
                                <input
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g. Alex"
                                    className="w-full bg-zinc-950/50 border border-zinc-700/50 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all shadow-inner focus:border-purple-500 placeholder-zinc-600"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-zinc-300 text-xs font-bold uppercase tracking-widest pl-1">Skill Level</label>
                                <select
                                    value={skill}
                                    onChange={(e) => setSkill(e.target.value)}
                                    className="w-full bg-zinc-950/50 border border-zinc-700/50 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all shadow-inner focus:border-purple-500 appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%239CA3AF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-no-repeat bg-[position:right_16px_center]"
                                >
                                    <option value="Beginner">Beginner</option>
                                    <option value="Intermediate">Intermediate</option>
                                    <option value="Advanced">Advanced</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-zinc-300 text-xs font-bold uppercase tracking-widest pl-1">Learning Style</label>
                                <select
                                    value={style}
                                    onChange={(e) => setStyle(e.target.value)}
                                    className="w-full bg-zinc-950/50 border border-zinc-700/50 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all shadow-inner focus:border-purple-500 appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%239CA3AF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-no-repeat bg-[position:right_16px_center]"
                                >
                                    <option value="Visual">Visual (Diagrams & Examples)</option>
                                    <option value="Theoretical">Theoretical (Concepts & Texts)</option>
                                    <option value="Practical">Practical (Hands-on & Code)</option>
                                </select>
                            </div>
                        </div>
                        <div className="p-8 pt-6 bg-zinc-900/40 border-t border-white/5 relative z-10">
                            <button
                                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl px-4 py-3.5 font-bold tracking-wide transition-all shadow-[0_0_20px_rgba(147,51,234,0.4)] disabled:opacity-50 disabled:shadow-none flex items-center justify-center group transform hover:scale-[1.02] active:scale-95"
                                onClick={handleCreateProfile}
                                disabled={loading || !name}
                            >
                                {loading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : null}
                                {loading ? 'Initializing Interface...' : 'Generate Profile'}
                                {!loading && <Sparkles className="w-4 h-4 ml-2 opacity-50 group-hover:opacity-100 transition-opacity" />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Step 2: Topic Selection
    if (!roadmap || !activeTopic) {
        return (
            <div className="relative flex flex-col h-screen w-full bg-zinc-950 text-white font-sans overflow-hidden">
                {/* 3D Avatar Background with intense glowing ambient light */}
                <div className="absolute inset-0 z-0 text-white/5 text-[200px] font-black leading-none pointer-events-none select-none overflow-hidden flex flex-wrap justify-center items-center opacity-30">
                    LEARN AI EDUCATE
                </div>
                <div className="absolute inset-0 z-0">
                    <TalkingHead />
                    <div className="absolute inset-0 bg-zinc-950/70 backdrop-blur-md" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-indigo-500/20 rounded-full blur-[150px] mix-blend-screen pointer-events-none animate-pulse duration-[5s]"></div>
                </div>

                {/* Topic selection overlay */}
                <div className="relative z-10 flex flex-col items-center justify-center flex-1 px-6">
                    <div className="w-full max-w-2xl text-center space-y-10 group">
                        <div className="flex justify-center items-center gap-4">
                            <div className="inline-flex items-center gap-2 bg-indigo-500/10 backdrop-blur-md border border-indigo-500/30 px-5 py-2.5 rounded-full text-indigo-300 text-sm font-bold tracking-widest uppercase shadow-[0_0_20px_rgba(99,102,241,0.2)]">
                                <Brain className="w-4 h-4" /> Welcome back, <span className="text-white">{profile.name}</span>
                            </div>
                            <button
                                onClick={() => setShowDashboard(true)}
                                className="inline-flex items-center gap-2 bg-zinc-800/60 hover:bg-zinc-700/80 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-full text-zinc-300 text-sm font-bold tracking-widest uppercase transition-all shadow-lg active:scale-95"
                            >
                                <Settings className="w-4 h-4" /> Dashboard
                            </button>
                        </div>

                        <div className="space-y-4">
                            <h2 className="text-5xl md:text-6xl font-black tracking-tighter bg-gradient-to-br from-white via-indigo-100 to-purple-400 bg-clip-text text-transparent drop-shadow-lg">
                                What will you master?
                            </h2>
                            <p className="text-zinc-400 text-lg md:text-xl font-medium max-w-lg mx-auto">
                                The AI generates a tailored hyper-curriculum and teaches you through an interactive 3D avatar.
                            </p>
                        </div>

                        <div className="flex max-w-lg mx-auto items-center gap-3 relative z-20">
                            <div className="relative flex-1 group">
                                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                                <input
                                    value={topicInput}
                                    onChange={(e) => setTopicInput(e.target.value)}
                                    placeholder="e.g., Quantum Physics, Next.js, Photosynthesis..."
                                    className="relative w-full bg-zinc-900/90 backdrop-blur-xl border border-white/10 text-white text-lg h-16 px-6 rounded-full shadow-inner focus:outline-none focus:border-indigo-500 transition-all placeholder-zinc-500"
                                    onKeyDown={(e) => e.key === 'Enter' && handleGenerateRoadmap()}
                                />
                            </div>
                            <button
                                onClick={handleGenerateRoadmap}
                                disabled={loading || !topicInput}
                                className="h-16 w-16 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-500 hover:scale-105 shrink-0 flex items-center justify-center disabled:opacity-50 disabled:hover:scale-100 transition-all shadow-[0_0_30px_rgba(99,102,241,0.5)] border border-white/20 active:scale-95"
                            >
                                {loading ? <Loader2 className="w-6 h-6 animate-spin text-white" /> : <Sparkles className="w-6 h-6 text-white drop-shadow-md" />}
                            </button>
                        </div>

                        <div className="h-4">
                            {loading ? (
                                <p className="text-sm font-semibold text-indigo-400 animate-pulse tracking-wide uppercase">Synthesizing personalized curriculum...</p>
                            ) : (
                                <p className="text-xs font-semibold text-zinc-500 tracking-wide uppercase">Press Enter to Begin</p>
                            )}
                        </div>

                        {learningHistory.length > 0 && (
                            <div className="mt-8 relative z-20 bg-zinc-900/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-2xl max-w-lg mx-auto text-left">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-2 text-zinc-400">
                                        <History className="w-4 h-4" />
                                        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-300">Your Mastered Topics</h3>
                                    </div>
                                    <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">{learningHistory.length} Total</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {learningHistory.map((hist, idx) => (
                                        <span key={idx} className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold rounded-full shadow-[0_0_10px_rgba(16,185,129,0.1)]">
                                            {hist.topic}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Dashboard Modal */}
                {showDashboard && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className="w-full max-w-lg bg-zinc-950/90 backdrop-blur-2xl border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.8)] rounded-3xl overflow-hidden flex flex-col max-h-[90vh]">
                            <div className="p-6 border-b border-white/5 flex justify-between items-center bg-zinc-900/50">
                                <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400 flex items-center gap-2">
                                    <Settings className="w-5 h-5 text-indigo-400" /> Learner Dashboard
                                </h2>
                                <button onClick={() => setShowDashboard(false)} className="text-zinc-500 hover:text-white transition-colors bg-zinc-800/50 hover:bg-zinc-700/50 p-2 rounded-full">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8">
                                {/* Profile Update Form */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">Update Profile</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest pl-1">Skill Level</label>
                                            <select
                                                value={editSkill}
                                                onChange={(e) => setEditSkill(e.target.value)}
                                                className="w-full bg-zinc-900 border border-zinc-700/50 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-inner focus:border-indigo-500 appearance-none"
                                            >
                                                <option value="Beginner">Beginner</option>
                                                <option value="Intermediate">Intermediate</option>
                                                <option value="Advanced">Advanced</option>
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest pl-1">Learning Style</label>
                                            <select
                                                value={editStyle}
                                                onChange={(e) => setEditStyle(e.target.value)}
                                                className="w-full bg-zinc-900 border border-zinc-700/50 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-inner focus:border-indigo-500 appearance-none"
                                            >
                                                <option value="Visual">Visual</option>
                                                <option value="Theoretical">Theoretical</option>
                                                <option value="Practical">Practical</option>
                                            </select>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleUpdateProfile}
                                        disabled={updatingProfile}
                                        className="w-full bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 rounded-xl px-4 py-2.5 font-bold tracking-wide transition-all disabled:opacity-50 flex items-center justify-center text-sm"
                                    >
                                        {updatingProfile ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                        Update Preferences
                                    </button>
                                </div>

                                {/* History Section */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-widest border-b border-white/5 pb-2">Learning History</h3>
                                    {learningHistory.length === 0 ? (
                                        <p className="text-zinc-500 text-sm italic">You haven't mastered any topics yet. Start learning!</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {learningHistory.map((hist, idx) => (
                                                <div key={idx} className="flex justify-between items-center bg-zinc-900/50 border border-white/5 p-3 rounded-xl">
                                                    <span className="text-zinc-200 font-medium text-sm">{hist.topic}</span>
                                                    <span className="text-zinc-500 text-xs font-mono">{new Date(hist.completed_at).toLocaleDateString()}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // Step 3: Full 3D Avatar AI Teacher with Roadmap Timeline
    return (
        <div className="flex h-screen w-full bg-zinc-950 font-sans overflow-hidden relative">

            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[150px] mix-blend-screen pointer-events-none"></div>

            {/* Top bar overlay */}
            <div className="absolute top-0 left-0 w-full p-5 flex justify-between items-center z-50 bg-gradient-to-b from-zinc-950 via-zinc-950/60 to-transparent pointer-events-none">
                <div className="flex items-center gap-3 pointer-events-auto">
                    <div className="flex items-center gap-2 bg-zinc-900/80 backdrop-blur-xl px-4 py-2 rounded-full border border-white/10 shadow-lg">
                        <Brain className="text-indigo-400 w-4 h-4" />
                        <span className="text-zinc-100 text-sm font-bold tracking-wide">{activeTopic}</span>
                    </div>

                    <div className="flex items-center gap-2 bg-zinc-900/80 backdrop-blur-xl px-4 py-2 rounded-full border border-white/10 shadow-lg">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-400 text-sm font-black">{completionPercent}%</span>
                        <span className="text-zinc-400 text-xs font-bold uppercase tracking-widest hidden sm:inline">Complete</span>
                    </div>
                </div>

                <div className="flex items-center gap-2 pointer-events-auto">
                    <button onClick={() => { clearSession(); }} className="flex items-center text-zinc-400 hover:text-white bg-zinc-900/60 hover:bg-rose-500/20 hover:border-rose-500/50 backdrop-blur-xl rounded-full shadow-lg border border-white/10 px-4 py-2 text-sm font-bold transition-all group">
                        <LogOut className="w-4 h-4 mr-2 group-hover:text-rose-400" /> <span className="hidden sm:inline">End Session</span>
                    </button>
                </div>
            </div>

            {/* Left Sidebar: Roadmap Timeline */}
            <div className="w-[300px] shrink-0 h-full z-40 flex flex-col pt-20 pb-0 bg-zinc-950/80 backdrop-blur-3xl border-r border-white/5 shadow-[20px_0_40px_rgba(0,0,0,0.5)]">
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-1 custom-scrollbar">
                    <h3 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] mb-6 px-1 drop-shadow-md">Curriculum</h3>

                    {roadmapArray.map((item: any, index: number) => (
                        <div key={index} className="flex items-start gap-4 group">
                            {/* Timeline line + dot */}
                            <div className="flex flex-col items-center shrink-0">
                                <div className={`w-3.5 h-3.5 rounded-full border-2 mt-1 relative 
                                    ${item.completed
                                        ? 'bg-emerald-500 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.8)]'
                                        : index === 0
                                            ? 'bg-indigo-500 border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.8)]'
                                            : 'bg-zinc-800 border-zinc-600 group-hover:border-zinc-500'
                                    }`}>
                                    {index === 0 && !item.completed && (
                                        <div className="absolute inset-0 bg-indigo-400 rounded-full animate-ping opacity-50"></div>
                                    )}
                                </div>
                                {index < roadmapArray.length - 1 && (
                                    <div className={`w-0.5 flex-1 min-h-[48px] my-1 rounded-full ${item.completed ? 'bg-gradient-to-b from-emerald-500 to-zinc-800' : 'bg-zinc-800'}`} />
                                )}
                            </div>

                            {/* Module label */}
                            <div className="flex-1 pb-6 pt-0.5">
                                <div className="flex items-center justify-between">
                                    <p className={`text-sm font-black leading-tight tracking-wide ${item.completed ? 'text-emerald-400' : index === 0 ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-300 transition-colors'}`}>
                                        {item.module}
                                    </p>
                                    {!item.completed && (
                                        <button
                                            onClick={() => markModuleComplete(index)}
                                            title="Mark as complete"
                                            className="opacity-0 group-hover:opacity-100 p-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 transition-all border border-emerald-500/0 hover:border-emerald-500/30"
                                        >
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                                {item.duration && <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-600 mt-1 block">{item.duration}</span>}
                                {item.subtopics && (
                                    <div className="mt-2.5 space-y-1.5 mix-blend-screen">
                                        {item.subtopics.map((sub: string, si: number) => (
                                            <p key={si} className={`text-xs pl-2.5 border-l-2 ${index === 0 ? 'border-indigo-500/40 text-indigo-200' : 'border-zinc-800 text-zinc-600'}`}>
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
                <div className="p-6 bg-zinc-900/60 border-t border-white/5 relative z-10 backdrop-blur-xl">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2.5">
                        <span>Progress</span>
                        <span className="text-emerald-400 drop-shadow-md">{completionPercent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden shadow-inner">
                        <div className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(168,85,247,0.8)]" style={{ width: `${completionPercent}%` }} />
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

export default function LearnAI() {
    return (
        <WebSocketProvider>
            <LearnAIContent />
        </WebSocketProvider>
    );
}
