"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getClusters, Cluster, processEmbeddings } from "@/lib/api"; // Ensure processEmbeddings is exported
import ForceGraph from "@/components/ForceGraph";
import ClusterPanel from "@/components/ClusterPanel";
import { Download, Loader2, Share2, LayoutGrid, Network } from "lucide-react";
import { cn } from "@/lib/utils";


export default function Dashboard() {
    const params = useParams();
    const jobId = parseInt(params.jobId as string);

    const [clusters, setClusters] = useState<Cluster[]>([]);
    const [selectedCluster, setSelectedCluster] = useState<Cluster | null>(null);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<"graph" | "grid">("graph");


    useEffect(() => {
        const fetchData = async () => {
            try {
                if (!jobId) return;

                // Ensure embeddings are processed (idempotent)
                // We might have triggered it in upload, but good to be safe or poll
                // For now, assume it was triggered and we just fetch clusters.
                // If clusters are empty, maybe it's still processing?
                // In MVP, we just fetch.

                const data = await getClusters(jobId);
                setClusters(data);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [jobId]);

    const handleExport = async () => {
        const element = document.getElementById('dashboard-content');
        if (!element) return;

        const opt = {
            margin: 1,
            filename: `ideasynth-report-${jobId}.pdf`,
            image: { type: 'jpeg' as const, quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in' as const, format: 'letter' as const, orientation: 'landscape' as const }
        };
        const html2pdf = (await import("html2pdf.js")).default;
        html2pdf().set(opt).from(element).save();
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950">
                <div className="text-center space-y-4">
                    <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mx-auto" />
                    <p className="text-slate-400">Clustering your interests...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-[rgb(var(--bg-primary))] overflow-hidden" id="dashboard-content">
            <div className="flex-1 flex flex-col relative">
                {/* Glass Header */}
                <header className="absolute top-0 left-0 w-full z-10 px-8 py-6 flex justify-between items-center pointer-events-none">
                    <div className="animate-fade-in">
                        <h1 className="text-3xl font-bold text-white pointer-events-auto tracking-tight">
                            <span className="text-gradient">IdeaSynth</span> Dashboard
                        </h1>
                        <p className="text-[rgb(var(--text-secondary))] text-sm pointer-events-auto mt-1 font-medium">
                            Job ID: {jobId} • {clusters.length} Interest Groups
                        </p>
                    </div>
                    <div className="flex gap-3 pointer-events-auto animate-fade-in" style={{ animationDelay: "0.1s" }}>
                        <div className="glass-panel rounded-xl p-1.5 flex gap-1">
                            <button
                                onClick={() => setViewMode("graph")}
                                className={cn(
                                    "p-2.5 rounded-lg transition-all duration-300",
                                    viewMode === "graph"
                                        ? "bg-[rgba(99,102,241,0.2)] text-indigo-300 shadow-[0_0_15px_-5px_rgba(99,102,241,0.5)]"
                                        : "text-[rgb(var(--text-secondary))] hover:text-white hover:bg-[rgba(255,255,255,0.05)]"
                                )}
                                title="Graph View"
                            >
                                <Network size={20} />
                            </button>
                            <button
                                onClick={() => setViewMode("grid")}
                                className={cn(
                                    "p-2.5 rounded-lg transition-all duration-300",
                                    viewMode === "grid"
                                        ? "bg-[rgba(99,102,241,0.2)] text-indigo-300 shadow-[0_0_15px_-5px_rgba(99,102,241,0.5)]"
                                        : "text-[rgb(var(--text-secondary))] hover:text-white hover:bg-[rgba(255,255,255,0.05)]"
                                )}
                                title="Grid View"
                            >
                                <LayoutGrid size={20} />
                            </button>
                        </div>

                        <button
                            onClick={handleExport}
                            className="glass-button px-5 py-2 rounded-xl flex items-center gap-2 font-medium hover:scale-105 active:scale-95"
                        >
                            <Download size={18} />
                            <span>Export PDF</span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 w-full h-full pt-20 px-6 pb-6 overflow-hidden">
                    {viewMode === "graph" ? (
                        <div className="w-full h-full rounded-2xl overflow-hidden border border-[rgba(255,255,255,0.05)] shadow-2xl animate-scale-in">
                            <ForceGraph
                                clusters={clusters}
                                onClusterClick={setSelectedCluster}
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 overflow-y-auto h-full pb-20 pr-2 custom-scrollbar">
                            {clusters.map((cluster, idx) => (
                                <div
                                    key={cluster.id}
                                    onClick={() => setSelectedCluster(cluster)}
                                    className="glass-card p-6 rounded-2xl cursor-pointer group relative overflow-hidden animate-slide-up"
                                    style={{ animationDelay: `${idx * 0.05}s` }}
                                >
                                    <div className="absolute inset-0 bg-gradient-to-br from-[rgba(99,102,241,0.1)] to-[rgba(168,85,247,0.1)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                                    <div className="relative z-10">
                                        <div className="flex justify-between items-start mb-5">
                                            <div className="w-14 h-14 rounded-2xl bg-[rgba(99,102,241,0.1)] flex items-center justify-center text-indigo-400 font-bold text-xl group-hover:scale-110 group-hover:bg-[rgba(99,102,241,0.2)] transition-all duration-300 shadow-[0_0_20px_-5px_rgba(99,102,241,0.3)] border border-[rgba(99,102,241,0.2)]">
                                                {cluster.cluster_index}
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className="text-[10px] font-bold text-[rgb(var(--text-tertiary))] uppercase tracking-widest mb-0.5">Score</span>
                                                <span className="text-lg font-bold text-white tabular-nums">{Math.round(cluster.interest_score)}</span>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-2 mb-6 min-h-[56px]">
                                            {cluster.keywords.slice(0, 3).map((k, i) => (
                                                <span key={i} className="px-3 py-1.5 bg-[rgba(255,255,255,0.03)] text-[rgb(var(--text-secondary))] text-xs font-medium rounded-lg border border-[rgba(255,255,255,0.05)] group-hover:border-[rgba(99,102,241,0.3)] group-hover:text-indigo-200 transition-colors">
                                                    {k}
                                                </span>
                                            ))}
                                            {cluster.keywords.length > 3 && (
                                                <span className="px-2 py-1 text-[rgb(var(--text-tertiary))] text-xs font-medium">+{cluster.keywords.length - 3}</span>
                                            )}
                                        </div>

                                        <div className="space-y-3 border-t border-[rgba(255,255,255,0.05)] pt-5">
                                            {cluster.sample_titles.slice(0, 2).map((t, i) => (
                                                <div key={i} className="flex items-start gap-3 group/item">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/50 mt-1.5 shrink-0 group-hover/item:bg-indigo-400 transition-colors shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                                                    <p className="text-xs text-[rgb(var(--text-secondary))] truncate leading-relaxed group-hover/item:text-white transition-colors">{t}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <ClusterPanel
                jobId={jobId}
                cluster={selectedCluster}
                onClose={() => setSelectedCluster(null)}
            />
        </div>
    );
}
