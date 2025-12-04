"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadHistory, startDemo, processEmbeddings } from "@/lib/api";
import { Upload, FileJson, ArrowRight, Loader2 } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError("");

    try {
      const res = await uploadHistory(file);
      // Start processing embeddings immediately
      // In a real app we might show progress, here we just push to dashboard 
      // which will trigger the fetch/process
      // Actually, let's trigger process here to be safe
      await fetch(`http://localhost:8000/api/process/${res.job_id}/embed`, { method: "POST" });

      router.push(`/dashboard/${res.job_id}`);
    } catch (err) {
      setError((err as any).message || "Upload failed");
      setLoading(false);
    }
  };

  const useDemoData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await startDemo();
      // Process embeddings for the demo job
      await processEmbeddings(res.job_id);
      router.push(`/dashboard/${res.job_id}`);
    } catch (err) {
      setError("Failed to start demo mode");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

      <div className="z-10 max-w-2xl w-full text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-6xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
            IdeaSynth
          </h1>
          <p className="text-xl text-slate-400">
            Turn your browsing history into your next startup.
            <br />
            Powered by Gemini 2.5 Flash.
          </p>
        </div>

        <div className="glass p-12 rounded-2xl shadow-2xl space-y-8 transition-all hover:bg-white/10">
          <div className="relative group cursor-pointer">
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              disabled={loading}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            />
            <div className="border-2 border-dashed border-slate-600 rounded-xl p-10 transition-colors group-hover:border-indigo-500 group-hover:bg-indigo-500/5 flex flex-col items-center gap-4">
              <div className="p-4 bg-slate-800 rounded-full group-hover:scale-110 transition-transform">
                {loading ? <Loader2 className="animate-spin text-indigo-400" size={32} /> : <Upload className="text-indigo-400" size={32} />}
              </div>
              <div className="space-y-1">
                <p className="text-lg font-medium text-white">
                  {loading ? "Analyzing History..." : "Upload Chrome History JSON"}
                </p>
                <p className="text-sm text-slate-400">
                  Drag & drop or click to browse
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4">
            <div className="h-px bg-slate-700 flex-1" />
            <span className="text-slate-500 text-sm">OR</span>
            <div className="h-px bg-slate-700 flex-1" />
          </div>

          <button
            onClick={useDemoData}
            className="w-full py-3 px-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium transition-colors flex items-center justify-center gap-2"
          >
            Try Demo Mode <ArrowRight size={16} />
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400">
            {error}
          </div>
        )}

        <p className="text-xs text-slate-500">
          Your data stays local. We only extract titles and timestamps.
        </p>
      </div>
    </main>
  );
}
