"use client";

import { calendarPreviewRevision, isSchedulePreview, previewErrorMessage, scheduleCalendarPreview } from "@/lib/calendar/preview";
import { getWorkweekMonday } from "@/lib/seed";
import type { CalendarEvent, ProposedBlock, ScheduleBlocksResult, TeamMember } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, blockHours, formatDay, hoursText, memberColor, slotRange, Spinner, TONE_TEXT, weekdayDay, type Tone } from "./ui";

const DAY_MS = 24 * 60 * 60 * 1000;

/** proposed: dashed new slots · booked: solid live slots · unbooked: agreed but the calendar write failed */
export type StripMode = "proposed" | "booked" | "unbooked";

const LEGEND: Record<StripMode, string> = {
	proposed: "dashed = proposed",
	booked: "solid = booked",
	unbooked: "dashed = agreed, not booked yet"
};

function sameDay(iso: string, day: Date): boolean {
	return new Date(iso).toDateString() === day.toDateString();
}

function eventHours(events: CalendarEvent[]): number {
	return events.reduce((sum, e) => sum + Math.max(0, (Date.parse(e.end) - Date.parse(e.start)) / 3_600_000), 0);
}

export function MiniCalendarStrip({
	members,
	assigneeId,
	deadline,
	estimatedHours,
	calendarEvents,
	reservedEvents = [],
	frozenBlocks,
	excludeTaskId,
	mode = "proposed",
	title,
	note,
	onPlaced
}: {
	members: TeamMember[];
	assigneeId: string;
	deadline: string;
	estimatedHours: number;
	calendarEvents: CalendarEvent[];
	/** Slots of the assignee's other unbooked tasks; a change here also refreshes the preview. */
	reservedEvents?: CalendarEvent[];
	/** Exact blocks to show instead of asking the preview API (a sent proposal or a booking). */
	frozenBlocks?: ProposedBlock[];
	excludeTaskId?: string;
	mode?: StripMode;
	title?: string;
	/** Workload sentence appended to the fit status, e.g. "13h workload left". */
	note?: { text: string; tone: Tone };
	/** Hours the live preview could place, or null while unknown. */
	onPlaced?: (hours: number | null) => void;
}) {
	const [result, setResult] = useState<{ requestId: number; preview: ScheduleBlocksResult | null; error?: string } | null>(null);
	const [retry, setRetry] = useState(0);
	const calendarRevision = calendarPreviewRevision([...calendarEvents, ...reservedEvents], assigneeId);
	const requestKey = JSON.stringify([assigneeId, deadline, estimatedHours, excludeTaskId, calendarRevision, retry]);

	const shouldFetchLive = frozenBlocks === undefined && Boolean(assigneeId) && Number.isFinite(Date.parse(deadline)) && Number.isFinite(estimatedHours) && estimatedHours > 0;

	// Adjust before committing a render: returning to identical inputs is a NEW request,
	// as is reopening live mode after displaying a frozen proposal.
	const [request, setRequest] = useState({ key: requestKey, live: shouldFetchLive, id: 0 });
	if (request.key !== requestKey || request.live !== shouldFetchLive) {
		setRequest({ key: requestKey, live: shouldFetchLive, id: request.id + 1 });
	}
	const requestId = request.id;

	useEffect(() => {
		if (!shouldFetchLive) return;
		return scheduleCalendarPreview(
			signal =>
				apiFetch<ScheduleBlocksResult>("/api/calendar", {
					method: "POST",
					body: { memberId: assigneeId, estimatedHours, deadline, excludeTaskId },
					signal
				}),
			res => {
				if (!res.ok || !isSchedulePreview(res.data, estimatedHours)) {
					setResult({ requestId, preview: null, error: res.ok ? "The server returned an invalid preview." : previewErrorMessage(res.data, res.status) });
					return;
				}
				setResult({ requestId, preview: res.data });
			},
			() => setResult({ requestId, preview: null, error: "Unable to reach the calendar preview service." })
		);
	}, [shouldFetchLive, assigneeId, deadline, estimatedHours, excludeTaskId, requestId]);

	// Never draw a previous input's placement while its replacement is debouncing/loading.
	const preview = shouldFetchLive && result?.requestId === requestId ? result.preview : null;
	const loading = shouldFetchLive && result?.requestId !== requestId;
	const previewError = shouldFetchLive && result?.requestId === requestId ? result.error : null;

	const livePlaced = shouldFetchLive && preview ? preview.scheduledHours : null;
	useEffect(() => onPlaced?.(livePlaced), [livePlaced, onPlaced]);

	const blocks = useMemo(() => [...(frozenBlocks ?? preview?.blocks ?? [])].sort((a, b) => a.start.localeCompare(b.start)), [frozenBlocks, preview?.blocks]);
	const placed = frozenBlocks !== undefined ? blockHours(frozenBlocks) : (preview?.scheduledHours ?? 0);
	const hasPlacement = frozenBlocks !== undefined || preview !== null;

	const monday = useMemo(() => {
		const anchor = new Date(blocks[0]?.start ?? (deadline || Date.now()));
		return getWorkweekMonday(Number.isNaN(anchor.getTime()) ? new Date() : anchor);
	}, [blocks, deadline]);
	const days = useMemo(() => Array.from({ length: 5 }, (_, i) => new Date(monday.getTime() + i * DAY_MS)), [monday]);
	const multiWeek = blocks.some(b => getWorkweekMonday(new Date(b.start)).getTime() !== monday.getTime());
	const memberEvents = useMemo(() => calendarEvents.filter(e => e.memberId === assigneeId), [calendarEvents, assigneeId]);
	const color = memberColor(members, assigneeId);

	if (!assigneeId) {
		return <div className="rounded-lg border border-dashed border-[#D1CCC2] bg-[#F7F6F2] px-3 py-2.5 text-xs text-[#78716C]">Pick someone above to see where this lands in their week.</div>;
	}

	const missing = Math.max(0, estimatedHours - placed);
	let status: { text: string; tone: Tone };
	if (loading) status = { text: "Checking calendar…", tone: "muted" };
	else if (!hasPlacement) status = { text: previewError ? "Preview unavailable" : "Enter hours and a deadline", tone: "muted" };
	else if (mode === "unbooked") status = { text: "Not booked yet", tone: "muted" };
	else if (mode === "booked")
		status =
			missing > 0.01 ? { text: `${hoursText(placed)} of ${hoursText(estimatedHours)} booked · ${hoursText(missing)} unbooked`, tone: "amber" } : { text: `${hoursText(placed)} booked`, tone: "ok" };
	else if (placed <= 0) status = { text: "Nothing fits", tone: "bad" };
	else if (missing > 0.01) status = { text: `${hoursText(placed)} of ${hoursText(estimatedHours)} fit`, tone: "amber" };
	else status = { text: `${hoursText(estimatedHours)} fits`, tone: "ok" };
	if (note && hasPlacement && mode === "proposed" && placed > 0) {
		status = { text: `${status.text} · ${note.text}`, tone: status.tone === "ok" ? note.tone : status.tone };
	}

	const dashed = mode !== "booked";
	const chip = (block: ProposedBlock, labelled = true) => (
		<span
			key={block.start}
			title={labelled ? `${dashed ? "Proposed" : "Booked"} slot: ${formatDay(block.start)} ${slotRange(block)}` : undefined}
			className={`block truncate rounded px-1.5 font-mono text-[10px] font-semibold ${dashed ? "border border-dashed" : "border-l-[3px]"}`}
			style={dashed ? { borderColor: color.solid, color: color.solid, background: `${color.wash}80` } : { borderColor: color.solid, background: color.wash, color: "#111827" }}
		>
			{slotRange(block)}
		</span>
	);

	const dayContent = (day: Date) => {
		const meetings = eventHours(memberEvents.filter(e => e.kind === "meeting" && sameDay(e.start, day)));
		const other = memberEvents.filter(e => e.kind === "work_block" && e.taskId !== excludeTaskId && sameDay(e.start, day));
		return { meetings, other, mine: blocks.filter(b => sameDay(b.start, day)), due: Boolean(deadline) && sameDay(deadline, day) };
	};

	return (
		<div>
			<div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[11px]">
				<p className="font-semibold text-[#57534E]">
					{title ?? "Where it lands"}
					{blocks.length > 0 ? (
						<span className="font-normal" style={{ color: color.solid }}>
							{" "}
							· {LEGEND[mode]}
						</span>
					) : null}
				</p>
				<p role="status" className={`inline-flex items-center gap-1 font-mono font-semibold ${TONE_TEXT[status.tone]}`}>
					{loading ? <Spinner /> : null}
					{status.text}
				</p>
			</div>

			{previewError ? (
				<div role="alert" className="mb-2 rounded-md border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-2 text-xs text-[#881337]">
					<p>{previewError}</p>
					<button type="button" onClick={() => setRetry(value => value + 1)} className="mt-1 font-semibold underline underline-offset-2">
						Retry calendar preview
					</button>
				</div>
			) : null}

			{multiWeek ? (
				<ul className="divide-y divide-[#F0EEE9] rounded-lg border border-[#E5E2DC] text-xs">
					{[...new Set(blocks.map(b => new Date(b.start).toDateString()))].map(key => (
						<li key={key} className="flex items-center justify-between gap-2 px-3 py-1.5">
							<span className="font-mono text-[#57534E]">{formatDay(new Date(key).toISOString())}</span>
							<span className="flex flex-wrap justify-end gap-1">{blocks.filter(b => new Date(b.start).toDateString() === key).map(block => chip(block))}</span>
						</li>
					))}
					{deadline ? <li className="px-3 py-1.5 font-mono font-bold text-[#111827]">{formatDay(deadline)} · Due</li> : null}
				</ul>
			) : (
				<>
					<div className="hidden grid-cols-5 gap-1.5 sm:grid">
						{days.map(day => {
							const { meetings, other, mine, due } = dayContent(day);
							return (
								<div key={day.toISOString()} className={`min-h-[60px] space-y-1 rounded-md border border-[#E5E2DC] bg-white p-1.5 ${due ? "border-r-[3px] border-r-[#111827]" : ""}`}>
									<div className="flex items-center justify-between font-mono text-[10px] text-[#78716C]">
										<span>{weekdayDay(day)}</span>
										{due ? <span className="font-bold text-[#111827]">Due</span> : null}
									</div>
									{meetings > 0 ? <div className="bg-hatch-meeting truncate rounded border border-[#D1CCC2] px-1.5 text-[10px] text-[#57534E]">Meetings {hoursText(meetings)}</div> : null}
									{[...new Set(other.map(e => e.title))].map(title => (
										<div key={title} title={title} className="truncate rounded border-l-2 border-l-[#A8A29E] bg-[#ECEAE4] px-1.5 text-[10px] text-[#57534E]">
											{title.replace(/^Work:\s*/, "")} {hoursText(eventHours(other.filter(e => e.title === title)))}
										</div>
									))}
									{mine.map(block => chip(block))}
								</div>
							);
						})}
					</div>
					<ul className="divide-y divide-[#F0EEE9] rounded-lg border border-[#E5E2DC] text-xs sm:hidden">
						{days.map(day => {
							const { meetings, other, mine, due } = dayContent(day);
							if (!due && mine.length === 0 && meetings === 0 && other.length === 0) return null;
							return (
								<li key={day.toISOString()} className="flex items-center justify-between gap-2 px-3 py-1.5">
									<span className={`font-mono ${due ? "font-bold text-[#111827]" : "text-[#57534E]"}`}>
										{weekdayDay(day)}
										{due ? " · Due" : ""}
									</span>
									<span className="flex flex-wrap items-center justify-end gap-1 text-[#78716C]">
										{mine.map(block => chip(block, false))}
										{[meetings > 0 ? `meetings ${hoursText(meetings)}` : "", other.length > 0 ? `other work ${hoursText(eventHours(other))}` : ""].filter(Boolean).join(" · ")}
									</span>
								</li>
							);
						})}
					</ul>
				</>
			)}
		</div>
	);
}
