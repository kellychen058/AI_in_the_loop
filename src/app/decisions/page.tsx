"use client";

import { Banner, formatStamp, Pill, TONE_TEXT } from "@/components/ui";
import { usePersona } from "@/context/PersonaContext";
import { buildEvaluationExport } from "@/lib/evaluation";
import { buildLedgerCards, buildLedgerDeclines } from "@/lib/ledger";
import Link from "next/link";
import { useMemo } from "react";

export default function DecisionsPage() {
	const { db, loading, error } = usePersona();
	const declines = useMemo(() => (db ? buildLedgerDeclines(db) : []), [db]);
	const cards = useMemo(() => (db ? buildLedgerCards(db) : []), [db]);

	function exportJson() {
		if (!db) return;
		const payload = buildEvaluationExport(db);
		const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
		const link = document.createElement("a");
		link.href = url;
		link.download = `evaluation-log-${payload.exportedAt.slice(0, 19).replace(/:/g, "-")}.json`;
		link.click();
		URL.revokeObjectURL(url);
	}

	const taskLink = (taskId: string, title: string, live: boolean) =>
		live ? (
			<Link href={`/?task=${encodeURIComponent(taskId)}`} className="font-semibold text-[#111827] underline underline-offset-2">
				{title}
			</Link>
		) : (
			<b className="text-[#111827]">{title}</b>
		);

	return (
		<div className="mx-auto max-w-4xl space-y-4">
			<div className="flex flex-wrap items-end justify-between gap-2">
				<div>
					<h1 className="text-lg font-bold tracking-tight text-[#111827]">Ledger</h1>
					<p className="text-xs text-[#57534E]">Drafts and human decisions, grouped by task, most recent first.</p>
				</div>
				<button type="button" onClick={exportJson} disabled={!db} className="text-[11px] font-semibold text-[#57534E] underline underline-offset-2 hover:text-[#111827] disabled:opacity-40">
					Export JSON
				</button>
			</div>

			{error ? (
				<Banner tone="error" title="Couldn't load the latest data">
					{error}
				</Banner>
			) : null}
			{loading ? <p className="text-xs text-[#78716C]">Loading…</p> : null}

			{declines.length > 0 ? (
				<section className="rounded-xl border border-[#FECDD3] bg-white p-4 shadow-sm">
					<h2 className="text-sm font-bold text-[#111827]">
						Declines <span className="font-normal text-[#78716C]">· Desk may ask for a reason before similar terms go to that person again</span>
					</h2>
					<ul className="mt-2 divide-y divide-[#F0EEE9] text-xs text-[#57534E]">
						{declines.map(d => (
							<li key={d.id} className="flex items-start justify-between gap-3 py-2">
								<div>
									{taskLink(d.taskId, d.taskTitle, d.live)} — {d.text}: “{d.reason}”
									{d.override ? (
										<span className="block text-[#B45309]">
											<b>Overridden by {d.override.by}:</b> “{d.override.reason}”
										</span>
									) : null}
								</div>
								<span className="shrink-0 font-mono text-[11px] text-[#78716C]">{formatStamp(d.createdAt)}</span>
							</li>
						))}
					</ul>
				</section>
			) : null}

			{db && cards.length === 0 && declines.length === 0 ? <p className="rounded-xl border border-dashed border-[#D1CCC2] bg-white p-8 text-center text-xs text-[#78716C]">No decisions yet.</p> : null}

			{cards.map(card => (
				<section key={card.taskId} className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-sm">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
							{card.title}
							{card.status ? <Pill tone={card.status.tone}>{card.status.label}</Pill> : null}
						</h2>
						{card.live ? (
							<Link href={`/?task=${encodeURIComponent(card.taskId)}`} className="text-[11px] font-semibold text-[#111827] underline underline-offset-2">
								Open in Desk
							</Link>
						) : null}
					</div>
					<ol className="mt-2 space-y-1 text-xs text-[#57534E]">
						{card.events.map(event => (
							<li key={event.id} className="flex gap-2">
								<span className="w-24 shrink-0 font-mono text-[11px] text-[#78716C]">{formatStamp(event.timestamp)}</span>
								<span>
									<b className={event.tone ? TONE_TEXT[event.tone] : "text-[#111827]"}>{event.actor}</b> {event.text}
								</span>
							</li>
						))}
					</ol>
				</section>
			))}
		</div>
	);
}
