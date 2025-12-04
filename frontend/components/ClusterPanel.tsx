import { Cluster, Idea, generateIdeas } from "@/lib/api";
import { useState, useEffect } from "react";
import { Loader2, Lightbulb, X, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface ClusterPanelProps {
    jobId: number;
    cluster: Cluster | null;
    onClose: () => void;
}

export default function ClusterPanel({ jobId, cluster, onClose }: ClusterPanelProps) {
    const [ideas, setIdeas] = useState<Idea[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Reset state when cluster changes
    useEffect(() => {
        setIdeas([]);
        setError("");

        // Try to fetch existing ideas (cache) when opening a cluster
        if (cluster) {
            generateIdeas(jobId, cluster.id, false)
                .then(data => {
                    if (data && data.length > 0) setIdeas(data);
                })
                .catch(() => {
                    // Ignore error, just means no ideas yet
                });
        }
    }, [cluster, jobId]);

    if (!cluster) return null;

    const handleGenerate = async () => {
        setLoading(true);
        setError("");
        try {
            // If ideas already exist, it means we are regenerating
            const isRegenerating = ideas.length > 0;
            const data = await generateIdeas(jobId, cluster.id, isRegenerating);
            setIdeas(data);
        } catch (err) {
            setError("Failed to generate ideas. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (!cluster) return null;

    return (
        <div className="fixed right-0 top-0 h-full w-[500px] glass-panel border-l border-[rgba(255,255,255,0.1)] shadow-2xl p-8 overflow-y-auto transform transition-transform duration-500 ease-out z-50 backdrop-blur-2xl">
            <button
                onClick={onClose}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-[rgba(255,255,255,0.1)] text-[rgb(var(--text-secondary))] hover:text-white transition-all duration-200"
            >
                <X size={20} />
            </button>

            <div className="mt-8 space-y-8 animate-fade-in">
                <div>
                    <h2 className="text-3xl font-bold text-white mb-4 tracking-tight">Interest Group {cluster.cluster_index}</h2>
                    <div className="flex flex-wrap gap-2">
                        {cluster.keywords.map((k, i) => (
                            <span key={i} className="px-3 py-1 bg-[rgba(99,102,241,0.1)] text-indigo-300 text-xs font-medium rounded-full border border-[rgba(99,102,241,0.2)] shadow-[0_0_10px_-3px_rgba(99,102,241,0.3)]">
                                {k}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="bg-[rgba(15,23,42,0.4)] p-5 rounded-xl border border-[rgba(255,255,255,0.05)]">
                    <h3 className="text-xs font-bold text-[rgb(var(--text-tertiary))] mb-3 uppercase tracking-widest">Top Visits</h3>
                    <ul className="space-y-3">
                        {cluster.sample_titles.map((t, i) => (
                            <li key={i} className="text-sm text-[rgb(var(--text-secondary))] truncate flex items-center gap-3">
                                <div className="w-1 h-1 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                                {t}
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="pt-6 border-t border-[rgba(255,255,255,0.05)]">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-bold text-white flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-[rgba(250,204,21,0.1)] border border-[rgba(250,204,21,0.2)]">
                                <Lightbulb className="text-yellow-400" size={20} />
                            </div>
                            Startup Ideas
                        </h3>
                        {ideas.length > 0 && (
                            <button
                                onClick={handleGenerate}
                                disabled={loading}
                                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium hover:underline transition-all"
                            >
                                {loading ? "Regenerating..." : "Regenerate"}
                            </button>
                        )}
                    </div>

                    {ideas.length === 0 ? (
                        <button
                            onClick={handleGenerate}
                            disabled={loading}
                            className="w-full py-5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl font-semibold transition-all shadow-[0_0_20px_-5px_rgba(99,102,241,0.5)] hover:shadow-[0_0_30px_-5px_rgba(99,102,241,0.6)] hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : "Generate Ideas with Gemini 2.5"}
                        </button>
                    ) : (
                        <div className="space-y-6 pb-20">
                            {ideas.map((idea, i) => (
                                <div key={i} className="glass-card p-6 rounded-xl relative group animate-slide-up" style={{ animationDelay: `${i * 0.1}s` }}>
                                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300 flex gap-2 transform translate-y-2 group-hover:translate-y-0">
                                        <button
                                            onClick={() => navigator.clipboard.writeText(`${idea.title}\n\nProblem: ${idea.problem}\nSolution: ${idea.solution}`)}
                                            className="p-2 bg-[rgba(255,255,255,0.1)] hover:bg-indigo-600 rounded-lg text-[rgb(var(--text-secondary))] hover:text-white transition-colors backdrop-blur-md border border-[rgba(255,255,255,0.05)]"
                                            title="Copy to Clipboard"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
                                        </button>
                                    </div>

                                    <h4 className="text-xl font-bold text-white mb-4 pr-12 leading-tight">{idea.title}</h4>

                                    <div className="space-y-5">
                                        <div>
                                            <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-1.5 block flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> The Problem
                                            </span>
                                            <p className="text-sm text-[rgb(var(--text-secondary))] leading-relaxed">{idea.problem}</p>
                                        </div>

                                        <div>
                                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1.5 block flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> The Solution
                                            </span>
                                            <p className="text-sm text-[rgb(var(--text-secondary))] leading-relaxed">{idea.solution}</p>
                                        </div>

                                        <div className="grid grid-cols-2 gap-5 pt-2 border-t border-[rgba(255,255,255,0.05)]">
                                            <div>
                                                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-2 block">Monetization</span>
                                                <ul className="space-y-1.5">
                                                    {idea.monetization.map((m, j) => (
                                                        <li key={j} className="text-xs text-[rgb(var(--text-tertiary))] flex items-start gap-1.5">
                                                            <span className="text-emerald-500/50 mt-0.5">•</span>
                                                            {m}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                            {idea.market && (
                                                <div>
                                                    <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mb-2 block">Target Market</span>
                                                    <p className="text-xs text-[rgb(var(--text-tertiary))] leading-relaxed">{idea.market}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {error && <p className="text-red-400 text-sm mt-4 bg-red-500/10 p-3 rounded-lg border border-red-500/20">{error}</p>}
                </div>
            </div>
        </div>
    );
}
