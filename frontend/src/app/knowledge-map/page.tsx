"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Network, ShieldAlert, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { api, ConceptNode } from "@/lib/api";

const STATUS_STYLE: Record<
  ConceptNode["status"],
  { label: string; fill: string; stroke: string; badge: string }
> = {
  mastered: {
    label: "Mastered",
    fill: "#064e3b",
    stroke: "#10b981",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  developing: {
    label: "Developing",
    fill: "#2e1065",
    stroke: "#8b5cf6",
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
  weak: {
    label: "Weak",
    fill: "#4c0519",
    stroke: "#f43f5e",
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  not_tested: {
    label: "Not Tested",
    fill: "#1e293b",
    stroke: "#64748b",
    badge: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
};

export default function KnowledgeMapPage() {
  const [nodes, setNodes] = useState<ConceptNode[]>([]);
  const [selected, setSelected] = useState<ConceptNode | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getKnowledgeMap()
      .then((data) => {
        setNodes(data);
        if (data.length) setSelected(data[0]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredNodes = useMemo(() => {
    if (filter === "all") return nodes;
    return nodes.filter((n) => n.status === filter);
  }, [nodes, filter]);

  // Compute clean deterministic graph positions
  const positioned = useMemo(() => {
    const cols = 3;
    return filteredNodes.map((node, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return {
        node,
        x: 140 + col * 240,
        y: 95 + row * 145,
      };
    });
  }, [filteredNodes]);

  const posByConcept = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    positioned.forEach((p) => map.set(p.node.concept, { x: p.x, y: p.y }));
    return map;
  }, [positioned]);

  const svgHeight = Math.max(360, Math.ceil(filteredNodes.length / 3) * 155 + 60);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2.5">
              <Network className="h-5 w-5 text-violet-400" />
              Visual Knowledge Map
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Concepts are only marked Mastered after repeated high-confidence evidence across attempts.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {["all", "mastered", "developing", "weak", "not_tested"].map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  filter === st
                    ? "bg-violet-600/20 border-violet-500/40 text-violet-200"
                    : "bg-[#0b0f18] border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                {st === "all" ? "All Concepts" : STATUS_STYLE[st as ConceptNode["status"]].label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-80 rounded-xl border border-white/[0.08] bg-[#0b0f18] animate-pulse" />
        ) : nodes.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#0b0f18] p-10 text-center space-y-3">
            <p className="text-sm text-slate-300">Your Knowledge Map is currently empty.</p>
            <p className="text-xs text-slate-500">
              Complete your first viva examination to start mapping your conceptual mastery.
            </p>
            <Link
              href="/create-viva"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-medium"
            >
              Start a Viva
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Graph Canvas */}
            <div className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#0b0f18] p-4 overflow-x-auto">
              <svg viewBox={`0 0 760 ${svgHeight}`} className="w-full min-w-[640px] h-auto">
                <defs>
                  <marker id="arrow" markerWidth="8" markerHeight="8" refX="22" refY="4" orient="auto">
                    <path d="M0,0 L8,4 L0,8 Z" fill="rgba(148,163,184,0.45)" />
                  </marker>
                </defs>

                {/* Prerequisite Edges */}
                {positioned.map(({ node, x, y }) =>
                  node.prerequisites.map((pre) => {
                    const target = posByConcept.get(pre);
                    if (!target) return null;
                    return (
                      <line
                        key={`${pre}->${node.concept}`}
                        x1={target.x}
                        y1={target.y}
                        x2={x}
                        y2={y}
                        stroke="rgba(148,163,184,0.28)"
                        strokeWidth={1.5}
                        strokeDasharray="4 3"
                        markerEnd="url(#arrow)"
                      />
                    );
                  })
                )}

                {/* Concept Nodes */}
                {positioned.map(({ node, x, y }) => {
                  const st = STATUS_STYLE[node.status] || STATUS_STYLE.not_tested;
                  const isSel = selected?.id === node.id;
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setSelected(node)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={-96}
                        y={-34}
                        width={192}
                        height={68}
                        rx={12}
                        fill={st.fill}
                        stroke={isSel ? "#ffffff" : st.stroke}
                        strokeWidth={isSel ? 2.2 : 1.4}
                      />
                      <text
                        x={0}
                        y={-6}
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize={11.5}
                        fontWeight={600}
                      >
                        {node.concept.length > 24 ? node.concept.slice(0, 22) + "…" : node.concept}
                      </text>
                      <text x={0} y={14} textAnchor="middle" fill="#cbd5e1" fontSize={10}>
                        {node.attempts > 0 ? `${node.mastery_score}% • ${node.attempts} att.` : "Not tested"}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Node Inspector */}
            <div className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#0b0f18] p-5 space-y-5">
              {selected ? (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">{selected.subject}</span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border ${
                          (STATUS_STYLE[selected.status] || STATUS_STYLE.not_tested).badge
                        }`}
                      >
                        {(STATUS_STYLE[selected.status] || STATUS_STYLE.not_tested).label}
                      </span>
                    </div>
                    <h2 className="text-lg font-medium text-white mt-1.5">{selected.concept}</h2>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{selected.description}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-[#07090f] border border-white/[0.06] p-2.5">
                      <p className="text-[10px] text-slate-500">Mastery</p>
                      <p className="text-sm font-semibold text-white">{selected.mastery_score}%</p>
                    </div>
                    <div className="rounded-lg bg-[#07090f] border border-white/[0.06] p-2.5">
                      <p className="text-[10px] text-slate-500">Attempts</p>
                      <p className="text-sm font-semibold text-white">{selected.attempts}</p>
                    </div>
                    <div className="rounded-lg bg-[#07090f] border border-white/[0.06] p-2.5">
                      <p className="text-[10px] text-slate-500">Confidence</p>
                      <p className="text-sm font-semibold text-white">{Math.round(selected.confidence * 100)}%</p>
                    </div>
                  </div>

                  {selected.common_mistakes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-amber-300 flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5" /> Observed Gaps / Mistakes
                      </p>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {selected.common_mistakes.map((m) => (
                          <li key={m}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/[0.06]">
                    <p className="text-xs text-slate-400 mb-3 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                      Suggested Action: Practice explaining failure modes &amp; trade-offs for {selected.concept}.
                    </p>
                    <Link
                      href={`/create-viva?subject=${encodeURIComponent(selected.subject)}&topic=${encodeURIComponent(
                        selected.concept
                      )}`}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition"
                    >
                      Test This Concept <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-400">Select a concept node to inspect mastery evidence.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

