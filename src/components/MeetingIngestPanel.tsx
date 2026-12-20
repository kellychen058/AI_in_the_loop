"use client";

import { SAMPLE_MEETING_NOTES } from "@/lib/seed";
import type { Task } from "@/lib/types";
import { useEffect, useRef, useState } from "react";
import { PlusIcon, SparkleIcon, XIcon } from "./Icons";
import { apiFetch, Banner, buttonClass, errorText, inputClass, Spinner } from "./ui";

interface ExtractResponse {
	tasks: Task[];
	usedFallbackAi: boolean;
	aiWarning?: string;
	provider?: string;
}

export function MeetingIngestPanel({
	demo,
	currentUserId,
	onChanged,
	onCreated,
	onClose
}: {
	demo: boolean;
	currentUserId: string;
	onChanged: () => Promise<void>;
	onCreated: (firstTaskId?: string, notice?: { message: string; tone: "success" | "warning" }) => void;
	onClose: () => void;
}) {
	const [title, setTitle] = useState("");
	const [notes, setNotes] = useState("");
	const [busy, setBusy] = useState<null | "extract" | "manual">(null);
	const [outcome, setOutcome] = useState<{ tone: "warning" | "error"; title: string; detail?: string } | null>(null);
	const [manualOpen, setManualOpen] = useState(false);
	const [manualTitle, setManualTitle] = useState("");
	const [manualHours, setManualHours] = useState("4");
	// A persona switch unmounts the panel; a late response must not open a task for the new persona.
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);

	async function extract() {
		setBusy("extract");
		setOutcome(null);
		try {
			const result = await apiFetch<ExtractResponse>("/api/meetings/extract", { method: "POST", body: { title, rawNotes: notes, actorId: currentUserId } });
			if (!result.ok) {
				setOutcome({ tone: "error", title: errorText(result), detail: "Paste notes with action items, or add a task by hand." });
				return;
			}
			const { tasks, aiWarning } = result.data;
			if (tasks.length === 0) {
				setOutcome({ tone: "warning", title: "No tasks found in these notes.", detail: aiWarning });
				return;
			}
			await onChanged();
			if (mounted.current)
				onCreated(tasks[0].id, { message: `${tasks.length} draft task${tasks.length === 1 ? "" : "s"} created.${aiWarning ? ` ${aiWarning}` : ""}`, tone: aiWarning ? "warning" : "success" });
		} catch (err) {
			setOutcome({ tone: "error", title: err instanceof Error ? err.message : "Drafting failed." });
		} finally {
			setBusy(null);
		}
	}

	async function addManual() {
		setBusy("manual");
		setOutcome(null);
		const result = await apiFetch<{ task: Task }>("/api/tasks", { method: "POST", body: { actorId: currentUserId, title: manualTitle, estimatedHours: Number(manualHours) } });
		setBusy(null);
		if (!result.ok) {
			setOutcome({ tone: "error", title: errorText(result) });
			return;
		}
		await onChanged();
		if (mounted.current) onCreated(result.data.task?.id);
	}

	return (
		<section className="space-y-3 rounded-xl border border-[#E5E2DC] bg-white p-5 shadow-sm">
			<div className="flex items-start justify-between gap-3">
				<div>
					<h2 className="text-base font-bold text-[#111827]">New tasks from meeting notes</h2>
					<p className="mt-0.5 text-xs text-[#57534E]">Paste notes. You get draft tasks to review — nothing is sent or booked yet.</p>
				</div>
				<button type="button" onClick={onClose} disabled={busy !== null} className="rounded-md p-1 disabled:opacity-40 text-[#57534E] hover:bg-[#F7F6F2] hover:text-[#111827]" aria-label="Close">
					<XIcon className="h-4 w-4" />
				</button>
			</div>

			<label className="block text-[11px] font-semibold text-[#57534E]">
				Meeting title
				<input className={`${inputClass} mt-1 font-normal`} placeholder="e.g. Design sync" value={title} onChange={e => setTitle(e.target.value)} />
			</label>
			<label className="block text-[11px] font-semibold text-[#57534E]">
				Meeting notes
				<textarea
					className={`${inputClass} mt-1 font-mono text-xs font-normal leading-relaxed`}
					rows={7}
					placeholder="Paste notes (English, 繁體中文, or mixed)…"
					value={notes}
					onChange={e => setNotes(e.target.value)}
				/>
			</label>

			{outcome ? (
				<Banner tone={outcome.tone} title={outcome.title} onDismiss={() => setOutcome(null)}>
					{outcome.detail}
				</Banner>
			) : null}

			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap gap-3 text-xs font-semibold text-[#57534E]">
					{demo ? (
						<button
							type="button"
							className="underline underline-offset-2 hover:text-[#111827]"
							onClick={() => {
								setTitle("Sprint 12 Product & Engineering Sync");
								setNotes(SAMPLE_MEETING_NOTES);
							}}
						>
							Load sample notes
						</button>
					) : null}
					<button type="button" className="underline underline-offset-2 hover:text-[#111827]" onClick={() => setManualOpen(v => !v)} aria-expanded={manualOpen}>
						Add a task by hand
					</button>
				</div>
				<button type="button" className={buttonClass.primary} onClick={extract} disabled={busy !== null || !notes.trim()}>
					{busy === "extract" ? <Spinner /> : <SparkleIcon className="h-3.5 w-3.5" />}
					{busy === "extract" ? "Drafting…" : "Draft tasks"}
				</button>
			</div>

			{manualOpen ? (
				<div className="flex flex-wrap items-end gap-2 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-3">
					<label className="min-w-[200px] flex-1 text-[11px] font-semibold text-[#57534E]">
						Task title
						<input className={`${inputClass} mt-1 font-normal`} value={manualTitle} onChange={e => setManualTitle(e.target.value)} />
					</label>
					<label className="text-[11px] font-semibold text-[#57534E]">
						Hours
						<input type="number" min={0.5} step={0.5} className={`${inputClass} mt-1 w-20 font-mono`} value={manualHours} onChange={e => setManualHours(e.target.value)} />
					</label>
					<button type="button" className={buttonClass.secondary} onClick={addManual} disabled={busy !== null || !manualTitle.trim()}>
						{busy === "manual" ? <Spinner /> : <PlusIcon className="h-3.5 w-3.5" />} Add draft
					</button>
				</div>
			) : null}
		</section>
	);
}
