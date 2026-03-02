'use client';

import { RoadmapModule } from '@/store/useStudentStore';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2, Circle, Clock } from 'lucide-react';

interface RoadmapViewProps {
    roadmap: RoadmapModule[];
}

export default function RoadmapView({ roadmap }: RoadmapViewProps) {
    if (!roadmap || roadmap.length === 0) return null;

    return (
        <div className="space-y-6">
            <div className="pb-2 border-b border-zinc-800">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Your Learning Path</h3>
            </div>

            <div className="space-y-4">
                {roadmap.map((module, idx) => (
                    <div key={idx} className="relative pl-6 pb-4">
                        {/* Timeline Line */}
                        {idx < roadmap.length - 1 && (
                            <div className="absolute left-2.5 top-6 bottom-[-16px] w-[2px] bg-zinc-800" />
                        )}

                        {/* Timeline Node */}
                        <div className="absolute left-[-2px] top-1">
                            <div className="w-6 h-6 rounded-full bg-zinc-900 border-2 border-purple-500 flex items-center justify-center z-10 relative">
                                <span className="text-[10px] font-bold text-purple-400">{idx + 1}</span>
                            </div>
                        </div>

                        <Card className="bg-zinc-900/50 border-zinc-800 hover:border-purple-500/50 transition-colors shadow-sm">
                            <CardContent className="p-4 space-y-3">
                                <div className="flex justify-between items-start gap-4">
                                    <h4 className="font-semibold text-white leading-tight">{module.module}</h4>
                                    <div className="flex items-center text-xs text-zinc-500 shrink-0 bg-black/20 px-2 py-1 rounded-md">
                                        <Clock className="w-3 h-3 mr-1" />
                                        {module.duration}
                                    </div>
                                </div>

                                <ul className="space-y-2">
                                    {module.subtopics.map((sub, j) => (
                                        <li key={j} className="text-sm text-zinc-400 flex items-start gap-2">
                                            <Circle className="w-3 h-3 mt-1 text-zinc-700 shrink-0" />
                                            <span>{sub}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    </div>
                ))}
            </div>
        </div>
    );
}
