"use client";

import { liveBlocks } from "@/components/task-contract/status";
import { Banner, blockHours, buttonClass, Drawer, formatDue, hhmm, hoursText, memberColor, memberName, Pill } from "@/components/ui";
import { eventOwnerLine, WeekCalendarGrid, type GridEvent } from "@/components/WeekCalendarGrid";
import { usePersona } from "@/context/PersonaContext";
import { consolidateEvents } from "@/lib/calendar/layout";
import { bookedProposal } from "@/lib/deskQueue";
import { getWorkweekMonday } from "@/lib/seed";
import type { AppDatabase, Task } from "@/lib/types";
import Link from "next/link";
import { useMemo, useState } from "react";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Booked blocks come from the calendar; pending ones only for tasks with nothing booked yet. */
function weekEvents(db: AppDatabase): GridEvent[] {
	const pending: GridEvent[] = db.tasks
		.filter(t => (t.status === "pending_assignee" || t.status === "counter_proposed") && t.calendarEventIds.length === 0)
		.flatMap(t =>
			t.currentProposal.proposedBlocks.map((block, i) => ({
				id: `preview-${t.id}-v${t.currentProposal.version}-${i}`,
				memberId: t.currentProposal.assigneeId,
				title: t.title,
				start: block.start,
				end: block.end,
				kind: "preview" as const,
				taskId: t.id
			}))
		);
	return [...db.calendarEvents.map(e => ({ ...e })), ...pending];
}

function drawerStatus(db: AppDatabase, task: Task, event: GridEvent): { label: string; tone: "ok" | "amber" | "wait" } {
	if (event.kind === "preview") return { label: "Waiting for agreement", tone: "wait" };
	const booked = blockHours(liveBlocks(db, task));
	const agreed = bookedProposal(task, db.calendarEvents).estimatedHours;
	return booked + 0.01 < agreed ? { label: `Booked ${hoursText(booked)} of ${hoursText(agreed)}`, tone: "amber" } : { label: "Booked", tone: "ok" };
}

export default function CalendarPage() {
	const { db, error, currentUser } = usePersona();
	const [filter, setFilter] = useState<string | null>(null);
	const [weekOffset, setWeekOffset] = useState(0);
	const [mobileDay, setMobileDay] = useState(() => {
		const d = new Date().getDay();
		return d >= 1 && d <= 5 ? d - 1 : 0;
	});
	const [picked, setPicked] = useState<Pick<GridEvent, "id" | "taskId" | "start"> | null>(null);
	// Everyone stays in lookups and "Everyone" (their live bookings still count); only chips hide removed members.
	const members = useMemo(() => db?.members ?? [], [db]);
	const chipMembers = members.filter(m => !m.removed);

	const { monday, weekEnd, days } = useMemo(() => {
		const start = getWorkweekMonday(new Date());
		start.setDate(start.getDate() + weekOffset * 7);
		return { monday: start, weekEnd: new Date(start.getTime() + 5 * DAY_MS), days: Array.from({ length: 5 }, (_, i) => new Date(start.getTime() + i * DAY_MS)) };
	}, [weekOffset]);

	const events = useMemo(() => (db ? weekEvents(db).filter(e => Date.parse(e.end) > monday.getTime() && Date.parse(e.start) < weekEnd.getTime()) : []), [db, monday, weekEnd]);

	// Default to my own week when I have work in it, otherwise the whole team (e.g. a PM).
	const hasOwnWork = events.some(e => e.kind !== "meeting" && e.memberId === currentUser?.id);
	const active = filter ?? (hasOwnWork && currentUser ? currentUser.id : "all");
	const visibleIds = active === "all" ? members.map(m => m.id) : [active];

	// Re-read the clicked block from merged live data on every poll; a pending block that got booked becomes its work block.
	const merged = consolidateEvents(
		events,
		members,
		members.map(m => m.id)
	);
	const selected = picked
		? (merged.find(e => e.id === picked.id) ?? merged.find(e => e.kind === "work_block" && Boolean(picked.taskId) && e.taskId === picked.taskId && e.start === picked.start) ?? null)
		: null;
	const setSelected = (event: GridEvent | null) => setPicked(event ? { id: event.id, taskId: event.taskId, start: event.start } : null);

	const exportHref = active === "all" ? "/api/calendar/export" : `/api/calendar/export?memberId=${encodeURIComponent(active)}`;
	const selectedTask = selected?.taskId ? db?.tasks.find(t => t.id === selected.taskId) : undefined;

	const day = days[mobileDay] ?? days[0];
	const dayEvents = consolidateEvents(
		events.filter(e => new Date(e.start).toDateString() === day.toDateString()),
		members,
		visibleIds
	).sort((a, b) => a.start.localeCompare(b.start));

	const chip = (id: string, label: string, dot?: string) => (
		<button
			key={id}
			type="button"
			aria-pressed={active === id}
			onClick={() => setFilter(id)}
			className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${active === id ? "bg-[#111827] text-white" : "text-[#57534E] hover:text-[#111827]"}`}
		>
			{dot ? <span className="h-2 w-2 rounded-full ring-1 ring-white" style={{ background: dot }} /> : null}
			{label}
		</button>
	);

	return (
		<div className="space-y-3">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<h1 className="text-lg font-bold tracking-tight text-[#111827]">Week of {monday.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</h1>
					<div className="inline-flex rounded-lg border border-[#D1CCC2] bg-white text-xs font-semibold">
						<button type="button" aria-label="Previous week" onClick={() => setWeekOffset(w => w - 1)} className="px-2.5 py-1 hover:bg-[#F7F6F2]">
							‹
						</button>
						<button type="button" onClick={() => setWeekOffset(0)} disabled={weekOffset === 0} className="px-2.5 py-1 hover:bg-[#F7F6F2] disabled:text-[#A8A29E]">
							Today
						</button>
						<button type="button" aria-label="Next week" onClick={() => setWeekOffset(w => w + 1)} className="px-2.5 py-1 hover:bg-[#F7F6F2]">
							›
						</button>
					</div>
				</div>
				<div className="flex flex-wrap items-center gap-3">
					<div role="group" aria-label="Whose week" className="inline-flex flex-wrap rounded-full border border-[#E5E2DC] bg-white p-0.5">
						{chipMembers.map(m => chip(m.id, `${m.name.split(" ")[0]}${m.id === currentUser?.id ? " (you)" : ""}`, memberColor(members, m.id).solid))}
						{chip("all", "Everyone")}
					</div>
					<a href={exportHref} download className="text-[11px] font-semibold text-[#57534E] underline underline-offset-2 hover:text-[#111827]">
						Export .ics
					</a>
				</div>
			</div>

			{error ? (
				<Banner tone="error" title="Couldn't load the latest data">
					{error}
				</Banner>
			) : null}

			{db ? (
				<>
					<div className="hidden md:block">
						<WeekCalendarGrid monday={monday} members={members} visibleMemberIds={visibleIds} events={events} onSelect={setSelected} />
					</div>
					<section className="space-y-2 md:hidden">
						<div className="grid grid-cols-5 gap-1.5">
							{days.map((d, i) => (
								<button
									key={d.toISOString()}
									type="button"
									onClick={() => setMobileDay(i)}
									aria-pressed={mobileDay === i}
									className={`rounded-lg border py-1.5 text-xs font-semibold ${mobileDay === i ? "border-[#111827] bg-[#111827] text-white" : "border-[#E5E2DC] bg-white text-[#57534E]"}`}
								>
									{d.toLocaleDateString("en-US", { weekday: "short" })}
								</button>
							))}
						</div>
						<ul className="space-y-1.5 rounded-xl border border-[#E5E2DC] bg-white p-2.5">
							{dayEvents.length === 0 ? <li className="py-4 text-center text-xs text-[#78716C]">Nothing on this day.</li> : null}
							{dayEvents.map(e => {
								const color = memberColor(members, e.memberId);
								return (
									<li key={e.id}>
										<button
											type="button"
											onClick={() => setSelected(e)}
											className={`block w-full rounded-lg border px-3 py-2 text-left text-xs ${e.kind === "meeting" ? "bg-hatch-meeting border-[#D1CCC2] text-[#57534E]" : "text-[#111827]"}`}
											style={
												e.kind === "work_block"
													? { background: color.wash, borderColor: color.line, borderLeft: `3px solid ${color.solid}` }
													: e.kind === "preview"
														? { border: `1.5px dashed ${color.solid}`, color: color.solid }
														: undefined
											}
										>
											<span className="flex justify-between gap-2 font-mono text-[10px]">
												<span>
													{hhmm(new Date(e.start))}–{hhmm(new Date(e.end))}
												</span>
												<span>{eventOwnerLine(e, members)}</span>
											</span>
											<span className="mt-0.5 block font-semibold">{e.title.replace(/^Work:\s*/, "")}</span>
										</button>
									</li>
								);
							})}
						</ul>
					</section>
				</>
			) : (
				<p className="text-xs text-[#78716C]">Loading…</p>
			)}

			{selected ? (
				<Drawer
					title={selected.title.replace(/^Work:\s*/, "")}
					subtitle={selected.kind === "meeting" ? "Meeting" : `${selected.kind === "work_block" ? "Booked work" : "Pending proposal"} · ${memberName(members, selected.memberId)}`}
					onClose={() => setSelected(null)}
				>
					<dl className="grid grid-cols-[90px_1fr] gap-y-2 rounded-xl border border-[#E5E2DC] bg-white p-3.5 text-xs">
						{selected.kind === "meeting" ? (
							<>
								<dt className="text-[#78716C]">Who</dt>
								<dd className="text-[#111827]">{(selected.attendeeIds ?? [selected.memberId]).map(id => memberName(members, id)).join(", ")}</dd>
							</>
						) : null}
						<dt className="text-[#78716C]">This block</dt>
						<dd className="font-mono text-[#111827]">
							{new Date(selected.start).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · {hhmm(new Date(selected.start))}–{hhmm(new Date(selected.end))}
						</dd>
						{selectedTask && db ? (
							<>
								<dt className="text-[#78716C]">Due</dt>
								<dd className="font-mono text-[#111827]">{formatDue((selected.kind === "preview" ? selectedTask.currentProposal : bookedProposal(selectedTask, db.calendarEvents)).deadline)}</dd>
								<dt className="text-[#78716C]">Status</dt>
								<dd>
									<Pill tone={drawerStatus(db, selectedTask, selected).tone}>{drawerStatus(db, selectedTask, selected).label}</Pill>
								</dd>
								<dt className="text-[#78716C]">Task total</dt>
								<dd className="font-mono text-[#111827]">
									{selected.kind === "preview"
										? `${hoursText(selectedTask.currentProposal.estimatedHours)} proposed`
										: `${hoursText(blockHours(liveBlocks(db, selectedTask)))} booked of ${hoursText(bookedProposal(selectedTask, db.calendarEvents).estimatedHours)}`}
								</dd>
							</>
						) : null}
					</dl>
					{selectedTask ? (
						<Link href={`/?task=${encodeURIComponent(selectedTask.id)}`} className={`${buttonClass.primary} mt-4`}>
							Open in Desk
						</Link>
					) : null}
				</Drawer>
			) : null}
		</div>
	);
}
