import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StudentProfile {
    student_id: string;
    name: string;
    skill_level: string; // "Beginner" | "Intermediate" | "Advanced"
    learning_style: string;
    goals: string[];
}

export interface RoadmapModule {
    module: string;
    subtopics: string[];
    duration: string;
    completed?: boolean;
}

interface StudentState {
    profile: StudentProfile | null;
    activeTopic: string | null;
    roadmap: RoadmapModule[] | null;
    completedModules: number[];

    // Actions
    setProfile: (profile: StudentProfile) => void;
    setActiveTopic: (topic: string) => void;
    setRoadmap: (roadmap: RoadmapModule[]) => void;
    markModuleComplete: (index: number) => void;
    clearSession: () => void;
}

export const useStudentStore = create<StudentState>()(
    persist(
        (set, get) => ({
            profile: null,
            activeTopic: null,
            roadmap: null,
            completedModules: [],

            setProfile: (profile) => set({ profile }),
            setActiveTopic: (topic) => set({ activeTopic: topic }),
            setRoadmap: (roadmap) => set({ roadmap, completedModules: [] }),
            markModuleComplete: (index) => {
                const { roadmap, completedModules } = get();
                if (!roadmap) return;
                const newCompleted = [...new Set([...completedModules, index])];
                const updatedRoadmap = roadmap.map((mod, i) => ({
                    ...mod,
                    completed: newCompleted.includes(i)
                }));
                set({ completedModules: newCompleted, roadmap: updatedRoadmap });
            },
            clearSession: () => set({ activeTopic: null, roadmap: null, completedModules: [] }),
        }),
        {
            name: 'student-storage',
        }
    )
);
