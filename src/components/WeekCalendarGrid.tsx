"use client";

import { consolidateEvents, layoutOverlapColumns, type GridEvent } from "@/lib/calendar/layout";
import type { TeamMember } from "@/lib/types";
import { memberColor } from "./ui";

export type { GridEvent };

const START_HOUR = 9;
const END_HOUR = 18;
const HOUR_PX = 52;
const DAY_MS = 24 * 60 * 60 * 1000;

export function MeetingIcon() {
	return (
		<svg aria-hidden="true" viewBox="0 0 16 16" className="mr-1 inline h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
			<rect x="2" y="3" width="12" height="11" rx="1.5" />
			<path d="M2 6.5h12M5 1.5v3M11 1.5v3" />
		</svg>
	);
}

export function eventOwnerLine(event: GridEvent, members: TeamMember[]): string {
	const name = (id: string) => (members.find(m => m.id === id)?.name ?? id).split(" ")[0];
	if (event.kind === "meeting") {
		const attendees = event.attendeeIds ?? [event.memberId];
		const active = members.filter(m => !m.removed);
		return active.every(m => attendees.includes(m.id)) && active.length > 1 ? "Everyone" : attendees.map(name).join(", ");
	}
	return `${name(event.memberId)}${event.kind === "preview" ? " · pending" : ""}`;
}

export function WeekCalendarGrid({
	monday,
	members,
	visibleMemberIds,
	events,
	onSelect
}: {
	monday: Date;
	members: TeamMember[];
	visibleMemberIds: string[];
	events: GridEvent[];
	onSelect: (event: GridEvent) => void;
}) {
	const days = Array.from({ length: 5 }, (_, i) => new Date(monday.getTime() + i * DAY_MS));
	const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);
	const height = (END_HOUR - START_HOUR) * HOUR_PX;
	const todayKey = new Date().toDateString();
	const shown = consolidateEvents(events, members, visibleMemberIds);

	return (
		<div className="overflow-x-auto rounded-xl border border-[#E5E2DC] bg-white shadow-sm">
			<div className="min-w-[720px]">
				<div className="grid grid-cols-[52px_repeat(5,minmax(0,1fr))] border-b border-[#E5E2DC] bg-[#F7F6F2] text-xs font-semibold text-[#57534E]">
					<div />
					{days.map(day => (
						<div key={day.toISOString()} className={`border-l border-[#E5E2DC] px-2.5 py-2 ${day.toDateString() === todayKey ? "text-[#BE123C]" : ""}`}>
							{day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
						</div>
					))}
				</div>

				<div className="grid grid-cols-[52px_repeat(5,minmax(0,1fr))] pb-2 pt-2">
					<div className="relative" style={{ height }}>
						{hours.map((hour, i) => (
							<div key={hour} className="absolute right-2 font-mono text-[10px] text-[#78716C] tabular-nums" style={{ top: i * HOUR_PX - 6 }}>
								{String(hour).padStart(2, "0")}:00
							</div>
						))}
					</div>

					{days.map(day => {
						const dayStart = new Date(day);
						dayStart.setHours(START_HOUR, 0, 0, 0);
						const dayEnd = new Date(day);
						dayEnd.setHours(END_HOUR, 0, 0, 0);
						const dayEvents = shown
							.filter(e => Date.parse(e.end) > dayStart.getTime() && Date.parse(e.start) < dayEnd.getTime())
							.map(event => ({ event, startMs: Math.max(Date.parse(event.start), dayStart.getTime()), endMs: Math.min(Date.parse(event.end), dayEnd.getTime()) }));
						const placements = layoutOverlapColumns(dayEvents.map(({ event, startMs, endMs }) => ({ id: event.id, startMs, endMs })));
						return (
							<div key={day.toISOString()} className="relative border-l border-[#E5E2DC]" style={{ height }}>
								{hours.map((hour, i) => (
									<div key={hour} className="absolute inset-x-0 border-t border-[#F3F2ED]" style={{ top: i * HOUR_PX }} />
								))}
								{dayEvents.map(({ event, startMs, endMs }) => {
									const { column, columns } = placements.get(event.id) ?? { column: 0, columns: 1 };
									const top = ((startMs - dayStart.getTime()) / 3_600_000) * HOUR_PX;
									const blockHeight = Math.max(((endMs - startMs) / 3_600_000) * HOUR_PX - 2, 20);
									const color = memberColor(members, event.memberId);
									const narrow = columns > 2;
									const owner = eventOwnerLine(event, members);
									const style =
										event.kind === "meeting"
											? undefined
											: event.kind === "work_block"
												? { background: color.wash, borderColor: color.line, borderLeft: `3px solid ${color.solid}` }
												: { border: `1.5px dashed ${color.solid}`, background: `${color.wash}66`, color: color.solid };
									return (
										<button
											key={event.id}
											type="button"
											data-testid={`grid-${event.kind}`}
											onClick={() => onSelect(event)}
											title={`${event.title.replace(/^Work:\s*/, "")} — ${owner}`}
											className={`absolute z-10 overflow-hidden rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight hover:z-20 hover:ring-2 hover:ring-[#111827] focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-[#111827] ${
												event.kind === "meeting" ? "bg-hatch-meeting border-[#D1CCC2] text-[#57534E]" : "text-[#111827]"
											}`}
											style={{ top: top + 1, height: blockHeight, left: `calc(${(column / columns) * 100}% + 2px)`, width: `calc(${100 / columns}% - 4px)`, ...style }}
										>
											<span className={`block font-semibold ${columns > 1 || blockHeight < 60 ? "truncate" : "line-clamp-2"}`}>
												{event.kind === "meeting" ? <MeetingIcon /> : null}
												{event.title.replace(/^Work:\s*/, "")}
											</span>
											{blockHeight >= 36 ? <span className="mt-0.5 block truncate text-[10px]">{narrow ? (event.kind === "preview" ? "pending" : "") : owner}</span> : null}
										</button>
									);
								})}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}
