"use client";

import type { MeetingSession, Task } from "@/lib/types";
import { useState } from "react";
import { CheckIcon, XIcon } from "../Icons";
import { inputClass } from "../ui";
import { HighlightedTranscript } from "./HighlightedTranscript";
import type { Step } from "./status";

const DOT: Record<Step["state"], string> = {
	done: "bg-[#047857] text-white",
	now: "bg-[#111827] text-white",
	wait: "border-2 border-[#111827] text-[#111827]",
	todo: "border border-[#D1CCC2] text-[#78716C]",
	bad: "bg-[#BE123C] text-white",
	partial: "bg-[#B45309] text-white"
};
const LABEL: Record<Step["state"], string> = {
	done: "text-[#111827]",
	now: "text-[#111827]",
	wait: "text-[#111827]",
	todo: "text-[#78716C]",
	bad: "text-[#BE123C]",
	partial: "text-[#B45309]"
};

export function StepTracker({ steps, hint }: { steps: Step[]; hint: string }) {
	return (
		<div className="border-b border-[#E5E2DC] bg-[#F7F6F2] px-4 py-2.5 sm:px-5">
			<ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
				{steps.map((step, i) => (
					<li key={i} className={`inline-flex items-center gap-1.5 whitespace-nowrap ${LABEL[step.state]}`}>
						<span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${DOT[step.state]}`} aria-hidden="true">
							{step.state === "done" ? <CheckIcon className="h-3 w-3" /> : step.state === "bad" ? <XIcon className="h-3 w-3" /> : step.state === "partial" ? "!" : i + 1}
						</span>
						<span className="sm:hidden">{step.label.split(" ")[0]}</span>
						<span className="hidden sm:inline">{step.label}</span>
						{i < steps.length - 1 ? <span className="ml-0.5 h-px w-3 bg-[#D1CCC2] sm:w-6" aria-hidden="true" /> : null}
					</li>
				))}
			</ol>
			<p className="mt-1 text-xs text-[#57534E]">{hint}</p>
		</div>
	);
}

/** Verbatim quote with honest provenance; the meeting name opens the full notes. */
export function SourceQuote({ task, meeting }: { task: Task; meeting?: MeetingSession }) {
	const [open, setOpen] = useState(false);
	if (!task.sourceQuote) return <p className="mt-1 text-xs text-[#78716C]">Manual draft</p>;
	const origin = task.aiGenerated ? (meeting?.usedFallbackAi ? "Rule-based draft from" : "AI draft from") : "From";
	return (
		<div className="mt-1.5">
			<blockquote className="border-l-2 border-[#C7D2FE] pl-2.5 text-xs text-[#57534E]">
				“{task.sourceQuote}”{" "}
				<span className="text-[#78716C]">
					— {origin}{" "}
					{meeting?.rawNotes ? (
						<button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} className="underline underline-offset-2 hover:text-[#111827]">
							{meeting.title}
						</button>
					) : (
						(meeting?.title ?? "meeting notes")
					)}
				</span>
			</blockquote>
			{open && meeting?.rawNotes ? (
				<div className="mt-2 max-h-40 overflow-y-auto rounded-md border border-[#E5E2DC] bg-white p-2.5 text-xs">
					<HighlightedTranscript rawNotes={meeting.rawNotes} quote={task.sourceQuote} />
				</div>
			) : null}
		</div>
	);
}

const norm = (text: string) =>
	text
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();

/** A description only earns a line when it says more than the title and the quote. */
export function hasDistinctScope(task: Pick<Task, "title" | "description" | "sourceQuote">, description = task.description): boolean {
	const scope = norm(description);
	return scope !== "" && scope !== norm(task.title) && scope !== norm(task.sourceQuote) && !norm(task.sourceQuote).includes(scope);
}

export function ScopeLine({ description, onEdit }: { description: string; onEdit?: () => void }) {
	return (
		<p className="text-xs text-[#57534E]">
			<span className="font-semibold text-[#78716C]">Scope:</span> {description}
			{onEdit ? (
				<button type="button" onClick={onEdit} className="ml-1.5 text-[11px] font-semibold text-[#111827] underline underline-offset-2">
					Edit scope
				</button>
			) : null}
		</p>
	);
}

export function TermsInputs({ hours, deadline, onHours, onDeadline }: { hours: string; deadline: string; onHours: (value: string) => void; onDeadline: (value: string) => void }) {
	return (
		<div className="flex flex-wrap gap-3">
			<label className="text-[11px] font-semibold text-[#57534E]">
				Hours
				<input type="number" min={0.5} step={0.5} className={`${inputClass} mt-1 block w-24 font-mono tabular-nums`} value={hours} onChange={e => onHours(e.target.value)} />
			</label>
			<label className="text-[11px] font-semibold text-[#57534E]">
				Due (18:00)
				<input type="date" className={`${inputClass} mt-1 block w-44 font-mono tabular-nums`} value={deadline} onChange={e => onDeadline(e.target.value)} />
			</label>
		</div>
	);
}
