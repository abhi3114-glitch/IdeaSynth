"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Cluster } from "@/lib/api";


const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-full text-slate-400">Loading Visualization...</div>
});

interface ForceGraphProps {
    clusters: Cluster[];
    onClusterClick: (cluster: Cluster) => void;
}

export default function ForceGraph({ clusters, onClusterClick }: ForceGraphProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

    useEffect(() => {
        if (!containerRef.current) return;

        const updateDimensions = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.clientWidth,
                    height: containerRef.current.clientHeight
                });
            }
        };

        window.addEventListener('resize', updateDimensions);
        updateDimensions();

        return () => window.removeEventListener('resize', updateDimensions);
    }, []);

    // Prepare graph data
    const nodes = clusters.map(c => ({
        name: `Group ${c.cluster_index}`,
        // Use log scale for size to prevent massive blobs
        val: Math.log2((c.interest_score || 1) + 2) * 3,
        group: c.cluster_index,
        ...c
    }));

    // Create links - connect to root
    const links = nodes.map(n => ({
        source: "root",
        target: n.id
    }));

    const graphData = {
        nodes: [{ id: "root", name: "My Interests", val: 8, color: "#ffffff" }, ...nodes],
        links: links
    };

    return (
        <div ref={containerRef} className="w-full h-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-2xl">
            <ForceGraph2D
                width={dimensions.width}
                height={dimensions.height}
                graphData={graphData}
                nodeLabel="name"
                // Use a color palette based on group index
                nodeColor={(node: any) => {
                    if (node.id === "root") return "#ffffff";
                    const colors = ["#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#10b981", "#3b82f6", "#f59e0b"];
                    return colors[node.group % colors.length];
                }}
                nodeRelSize={6}
                linkColor={() => "#334155"}
                backgroundColor="#020617"
                onNodeClick={(node: any) => {
                    if (node.id !== "root") {
                        onClusterClick(node as Cluster);
                    }
                }}
                cooldownTicks={100}
                // Physics tuning
                d3VelocityDecay={0.3}
                d3AlphaDecay={0.02}
            />
        </div>
    );
}
