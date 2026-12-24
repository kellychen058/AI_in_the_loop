"use client";

import { memberWeekCapacity } from "@/lib/calendar/layout";
import type { CalendarEvent, TeamMember } from "@/lib/types";
import { hoursText } from "./ui";
import { memberDotClass } from "./WeekCalendarGrid";

const STATUS = {
	ok: { label: "Healthy", bar: "bg-[#047857]", text: "text-[#047857]" },
	near: { label: "Near cap", bar: "bg-[#B45309]", text: "text-[#B45309]" },
	over: { label: "Overloaded", bar: "bg-[#BE123C]", text: "text-[#BE123C]" }
} as const;

export function MemberCapacitySidebar({
	members,
	events,
	weekStart,
	weekEnd,
	selectedMemberId = "all",
	onSelectMember
}: {
	members: TeamMember[];
	events: CalendarEvent[];
	weekStart: Date;
	weekEnd: Date;
	selectedMemberId?: string;
	onSelectMember?: (memberId: string) => void;
}) {
	const rows = [...members].sort((a, b) => Number(Boolean(a.removed)) - Number(Boolean(b.removed)));
	return (
		<aside className="space-y-3 rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-sm">
			<div className="flex items-center justify-between gap-2">
				<div>
					<h2 className="text-xs font-bold uppercase tracking-wider text-[#57534E]">Team Capacity</h2>
					<p className="text-[11px] text-[#78716C]">Click a teammate to filter week</p>
				</div>
				{selectedMemberId !== "all" && onSelectMember ? (
					<button type="button" onClick={() => onSelectMember("all")} className="text-[11px] font-semibold text-[#111827] underline">
						All
					</button>
				) : null}
			</div>

			<div className="space-y-2">
				{rows.map(member => {
					const capacity = memberWeekCapacity(member, events, weekStart, weekEnd);
					const { meetingHours, taskHours } = capacity;
					const active = selectedMemberId === member.id;

					if (capacity.status === "inactive") {
						return (
							<button
								key={member.id}
								type="button"
								onClick={() => onSelectMember?.(active ? "all" : member.id)}
								className={`block w-full rounded-lg border p-2.5 text-left transition-colors ${
									active ? "border-[#111827] bg-[#F7F6F2] ring-1 ring-[#111827]" : "border-dashed border-[#E5E2DC] bg-[#FAF9F6] hover:bg-[#F7F6F2]"
								}`}
							>
								<span className="flex items-center gap-1.5 text-xs font-bold text-[#78716C]">
									<span className={`h-2.5 w-2.5 rounded-full opacity-50 ${memberDotClass(members, member.id)}`} />
									{member.name}
								</span>
								<div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#78716C] tabular-nums">
									<span>
										{hoursText(meetingHours)} mtgs · {hoursText(taskHours)} booked
									</span>
									<span>Inactive</span>
								</div>
							</button>
						);
					}

					const { remaining } = capacity;
					const status = STATUS[capacity.status];
					const pct = (value: number) => `${Math.min(100, (value / member.weeklyHours) * 100)}%`;

					return (
						<button
							key={member.id}
							type="button"
							onClick={() => onSelectMember?.(active ? "all" : member.id)}
							className={`block w-full rounded-lg border p-2.5 text-left transition-colors ${
								active ? "border-[#111827] bg-[#F7F6F2] ring-1 ring-[#111827]" : "border-[#E5E2DC] bg-white hover:bg-[#FAF9F6]"
							}`}
						>
							<div className="flex items-center justify-between gap-2">
								<span className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
									<span className={`h-2.5 w-2.5 rounded-full ${memberDotClass(members, member.id)}`} />
									{member.name}
								</span>
								<span className={`font-mono text-[11px] font-bold tabular-nums ${status.text}`}>
									{hoursText(remaining)} / {member.weeklyHours}h
								</span>
							</div>
							<div className="my-1.5 flex h-1.5 overflow-hidden rounded-full bg-[#ECEAE4]" role="img" aria-label={`${hoursText(remaining)} free of ${member.weeklyHours}h`}>
								<div className="bg-[#A8A29E]" style={{ width: pct(meetingHours) }} />
								<div className={status.bar} style={{ width: pct(taskHours) }} />
							</div>
							<div className="flex items-center justify-between font-mono text-[10px] text-[#57534E] tabular-nums">
								<span>
									{hoursText(meetingHours)} mtgs · {hoursText(taskHours)} booked
								</span>
								<span className={status.text}>{status.label}</span>
							</div>
						</button>
					);
				})}
			</div>
		</aside>
	);
}
