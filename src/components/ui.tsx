"use client";

import { getWorkweekMonday } from "@/lib/seed";
import type { ProposedBlock, TeamMember } from "@/lib/types";
import { useEffect, useRef, type ReactNode } from "react";
import { XIcon } from "./Icons";

export interface ApiResult<T> {
	ok: boolean;
	status: number;
	data: T & { code?: string; message?: string; error?: string };
}

export async function apiFetch<T = Record<string, unknown>>(url: string, init?: { method?: string; body?: unknown; signal?: AbortSignal }): Promise<ApiResult<T>> {
	const response = await fetch(url, {
		method: init?.method ?? "GET",
		headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
		body: init?.body === undefined ? undefined : JSON.stringify(init.body),
		cache: "no-store",
		signal: init?.signal
	});
	const data = (await response.json().catch(() => ({}))) as ApiResult<T>["data"];
	return { ok: response.ok, status: response.status, data };
}

export function errorText(result: ApiResult<unknown>): string {
	return result.data.message ?? result.data.error ?? `Request failed (${result.status})`;
}

export function memberName(members: TeamMember[], id: string | undefined): string {
	if (!id) return "Unassigned";
	return members.find(member => member.id === id)?.name ?? id;
}

export function firstName(members: TeamMember[], id: string | undefined): string {
	return memberName(members, id).split(" ")[0];
}

export function hhmm(date: Date): string {
	return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** yyyy-mm-dd in local time, for <input type="date">. */
export function toDateInput(iso: string | undefined): string {
	if (!iso) return "";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Deadlines picked by date mean end of that workday (18:00 local). */
export function fromDateInput(value: string): string {
	const [year, month, day] = value.split("-").map(Number);
	if (!year || !month || !day) return "";
	return new Date(year, month - 1, day, 18, 0, 0, 0).toISOString();
}

export function defaultDeadline(now: Date = new Date()): string {
	const friday = getWorkweekMonday(now);
	friday.setDate(friday.getDate() + 4);
	friday.setHours(18, 0, 0, 0);
	if (friday.getTime() < now.getTime()) friday.setDate(friday.getDate() + 7);
	return friday.toISOString();
}

export function hoursText(value: number): string {
	return `${Math.round(value * 10) / 10}h`;
}

/** "Wed, Dec 23" */
export function formatDay(iso: string | undefined): string {
	if (!iso) return "—";
	const date = new Date(iso);
	return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** "Wed, Dec 23, 18:00" */
export function formatDue(iso: string | undefined): string {
	if (!iso) return "—";
	const date = new Date(iso);
	return Number.isNaN(date.getTime()) ? "—" : `${formatDay(iso)}, ${hhmm(date)}`;
}

/** "Dec 20 17:06" */
export function formatStamp(iso: string): string {
	const date = new Date(iso);
	return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${hhmm(date)}`;
}

function clockHour(date: Date): string {
	return date.getMinutes() === 0 ? String(date.getHours()) : `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** "9–11" for a same-day slot. */
export function slotRange(block: ProposedBlock): string {
	return `${clockHour(new Date(block.start))}–${clockHour(new Date(block.end))}`;
}

export function blockHours(blocks: ProposedBlock[]): number {
	return blocks.reduce((sum, b) => sum + Math.max(0, (Date.parse(b.end) - Date.parse(b.start)) / 3_600_000), 0);
}

/** "Mon 21" */
export function weekdayDay(date: Date): string {
	return `${date.toLocaleDateString("en-US", { weekday: "short" })} ${date.getDate()}`;
}

/** "Mon 21, Tue 22" — the days a set of blocks covers. */
export function blockDays(blocks: ProposedBlock[]): string {
	const days = [...new Set(blocks.map(b => new Date(b.start).toDateString()))];
	return days.map(day => weekdayDay(new Date(day))).join(", ");
}

const PILL_TONES = {
	ok: "bg-[#ECFDF5] text-[#047857]",
	amber: "bg-[#FFFBEB] text-[#B45309]",
	bad: "bg-[#FFF1F2] text-[#BE123C]",
	wait: "bg-[#EEF2FF] text-[#4338CA]",
	muted: "bg-[#F3F2ED] text-[#57534E]"
} as const;

export type Tone = keyof typeof PILL_TONES;

export const TONE_TEXT: Record<Tone, string> = {
	ok: "text-[#047857]",
	amber: "text-[#B45309]",
	bad: "text-[#BE123C]",
	wait: "text-[#4338CA]",
	muted: "text-[#57534E]"
};

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
	return <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${PILL_TONES[tone]}`}>{children}</span>;
}

const BANNER_STYLES = {
	info: "border-[#C7D2FE] bg-[#EEF2FF] text-[#312E81]",
	warning: "border-[#FDE68A] bg-[#FFFBEB] text-[#78350F]",
	error: "border-[#FECDD3] bg-[#FFF1F2] text-[#881337]",
	success: "border-[#A7F3D0] bg-[#ECFDF5] text-[#064E3B]"
} as const;

export function Banner({ tone, title, children, onDismiss }: { tone: keyof typeof BANNER_STYLES; title?: string; children?: ReactNode; onDismiss?: () => void }) {
	return (
		<div role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-3.5 py-2.5 text-xs ${BANNER_STYLES[tone]}`}>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 space-y-0.5">
					{title ? <p className="font-semibold">{title}</p> : null}
					{children ? <div className="break-words opacity-90">{children}</div> : null}
				</div>
				{onDismiss ? (
					<button type="button" onClick={onDismiss} className="shrink-0 rounded p-0.5 text-xs font-semibold opacity-70 hover:opacity-100" aria-label="Dismiss message">
						<XIcon className="h-3.5 w-3.5" />
					</button>
				) : null}
			</div>
		</div>
	);
}

export function Drawer({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
	const panel = useRef<HTMLDivElement>(null);
	const close = useRef(onClose);
	useEffect(() => {
		close.current = onClose;
	});
	// Runs once per opening: polls re-render the page every few seconds and must not steal focus.
	useEffect(() => {
		const opener = document.activeElement as HTMLElement | null;
		panel.current?.querySelector<HTMLElement>("button")?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") close.current();
			if (e.key !== "Tab" || !panel.current) return;
			const focusable = [...panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
			const [first, last] = [focusable[0], focusable.at(-1)];
			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last?.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first?.focus();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => {
			window.removeEventListener("keydown", onKey);
			if (opener?.isConnected) opener.focus();
		};
	}, []);

	return (
		<div className="fixed inset-0 z-50 flex justify-end bg-[#111827]/35 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
			<div ref={panel} className="flex h-full w-full max-w-md flex-col border-l border-[#D1CCC2] bg-[#F7F6F2] shadow-2xl" onClick={e => e.stopPropagation()}>
				<div className="flex items-start justify-between gap-3 border-b border-[#E5E2DC] bg-white px-5 py-4">
					<div className="min-w-0">
						<h2 className="truncate text-sm font-bold text-[#111827]">{title}</h2>
						{subtitle ? <p className="mt-0.5 text-xs text-[#57534E]">{subtitle}</p> : null}
					</div>
					<button type="button" onClick={onClose} className="rounded-md p-1 text-[#57534E] hover:bg-[#F7F6F2] hover:text-[#111827]" aria-label="Close drawer">
						<XIcon className="h-4 w-4" />
					</button>
				</div>
				<div className="flex-1 overflow-y-auto p-5">{children}</div>
			</div>
		</div>
	);
}

/** Per-member colour, matching the Week grid. */
export const MEMBER_COLORS = [
	{ solid: "#6D28D9", wash: "#EDE9FE", line: "#C4B5FD" },
	{ solid: "#BE185D", wash: "#FCE7F3", line: "#F9A8D4" },
	{ solid: "#0F766E", wash: "#CCFBF1", line: "#5EEAD4" },
	{ solid: "#1D4ED8", wash: "#DBEAFE", line: "#93C5FD" }
] as const;

export function memberColor(members: TeamMember[], id: string | undefined) {
	const index = members.findIndex(m => m.id === id);
	return MEMBER_COLORS[(index < 0 ? 0 : index) % MEMBER_COLORS.length];
}

export const inputClass =
	"w-full rounded-lg border border-[#D1CCC2] bg-white px-3 py-1.5 text-sm text-[#111827] placeholder:text-[#78716C] focus:border-[#111827] focus:outline-none focus:ring-2 focus:ring-[#111827]/15";

export const buttonClass = {
	primary:
		"inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40",
	emerald:
		"inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#047857] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40",
	secondary:
		"inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D1CCC2] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] shadow-sm transition-colors hover:bg-[#F7F6F2] disabled:cursor-not-allowed disabled:opacity-40",
	danger:
		"inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3 py-1.5 text-xs font-semibold text-[#BE123C] transition-colors hover:bg-[#FFE4E6] disabled:cursor-not-allowed disabled:opacity-40"
};

export function Spinner() {
	return <span aria-hidden="true" className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}
