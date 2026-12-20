import { bookedProposal } from "./deskQueue";
import { isRejectionOverridden } from "./evaluation";
import { getAssignerId, isChange } from "./taskRoles";
import type { AppDatabase, AuditLogEntry, ProposedBlock, Task, TaskProposal } from "./types";

export type LedgerTone = "ok" | "amber" | "bad" | "wait" | "muted";

export interface LedgerEvent {
	id: string;
	timestamp: string;
	actor: string;
	text: string;
	tone?: LedgerTone;
}

export interface LedgerCard {
	taskId: string;
	title: string;
	live: boolean;
	status: { label: string; tone: LedgerTone } | null;
	latest: string;
	events: LedgerEvent[];
}

export interface LedgerDecline {
	id: string;
	taskId: string;
	taskTitle: string;
	live: boolean;
	text: string;
	reason: string;
	override?: { by: string; reason: string };
	createdAt: string;
}

const first = (db: Pick<AppDatabase, "members">, id: string | undefined) => (db.members.find(m => m.id === id)?.name ?? id ?? "Someone").split(" ")[0];
const hours = (value: number) => `${Math.round(value * 10) / 10}h`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const clock = (date: Date) => (date.getMinutes() === 0 ? String(date.getHours()) : `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`);
const blockHours = (blocks: ProposedBlock[]) => blocks.reduce((sum, b) => sum + (Date.parse(b.end) - Date.parse(b.start)) / 3_600_000, 0);

const clockTime = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
const weekdayDay = (date: Date) => `${date.toLocaleDateString("en-US", { weekday: "short" })} ${date.getDate()}`;

function blockDays(blocks: ProposedBlock[]): string {
	return [...new Set(blocks.map(b => new Date(b.start).toDateString()))].map(d => weekdayDay(new Date(d))).join(", ");
}

/** "Mon 9–10, 12–13" grouped per day. */
export function describeSlots(blocks: ProposedBlock[]): string {
	const byDay = new Map<string, string[]>();
	for (const block of [...blocks].sort((a, b) => a.start.localeCompare(b.start))) {
		const start = new Date(block.start);
		const key = weekdayDay(start);
		byDay.set(key, [...(byDay.get(key) ?? []), `${clock(start)}–${clock(new Date(block.end))}`]);
	}
	return [...byDay].map(([d, ranges]) => `${d} ${ranges.join(", ")}`).join(" · ");
}

/** Hours/deadline diff between two proposals, or null when only the slots moved. */
export function termsChange(prev: TaskProposal, next: TaskProposal): string | null {
	const parts: string[] = [];
	if (prev.estimatedHours !== next.estimatedHours) parts.push(`${hours(prev.estimatedHours)} → ${hours(next.estimatedHours)}`);
	if (prev.deadline !== next.deadline) {
		// Same calendar day: the time is what changed, so show it.
		const label = (iso: string) => (day(prev.deadline) === day(next.deadline) ? `${day(iso)} ${clockTime(iso)}` : day(iso));
		parts.push(`due ${label(prev.deadline)} → ${label(next.deadline)}`);
	}
	return parts.length > 0 ? parts.join(", ") : null;
}

function proposalOf(task: Task | undefined, version: unknown): TaskProposal | undefined {
	return task?.proposalHistory.find(p => p.version === version);
}

function withoutVersions(summary: string): string {
	return summary
		.replace(/\s*\(v\d+\)/g, "")
		.replace(/\bv\d+(, |: )/g, "")
		.replace(/\bto v\d+ /g, "");
}

function describeEntry(db: AppDatabase, entry: AuditLogEntry, task: Task | undefined, previous: AuditLogEntry | undefined): LedgerEvent[] {
	const base = { id: entry.id, timestamp: entry.timestamp };
	const actor = first(db, entry.actorId);
	const meta = entry.metadata ?? {};
	// Retry audit entries carry no version; they always belong to the confirmed one.
	const proposal = proposalOf(task, meta.version ?? (entry.action.startsWith("calendar_") ? task?.confirmedVersion : undefined));

	switch (entry.action) {
		case "task_drafted":
			return [{ ...base, actor, text: task && !task.aiGenerated ? "drafted it by hand" : "drafted it" }];
		case "meeting_ingested": {
			// One extraction entry covers every drafted task (metadata.taskIds).
			const meeting = db.meetings.find(m => m.id === meta.meetingId);
			return [{ ...base, actor: meta.usedFallbackAi ? "Rule-based" : "AI", text: `draft from ${meeting?.title ?? "meeting"} notes` }];
		}
		case "task_proposed":
			if (!proposal) break;
			return [{ ...base, actor, text: `proposed to ${first(db, proposal.assigneeId)} · ${hours(proposal.estimatedHours)}, due ${day(proposal.deadline)}` }];
		case "task_counter_proposed": {
			const before = proposalOf(task, meta.fromVersion);
			if (!proposal || !before) break;
			const change = termsChange(before, proposal);
			const note = proposal.note ? `: “${proposal.note}”` : "";
			const slots = [describeSlots(before.proposedBlocks), describeSlots(proposal.proposedBlocks)];
			if (change) return [{ ...base, actor, text: `asked for changes · ${change}${note}`, tone: "amber" }];
			if (JSON.stringify(before.proposedBlocks) === JSON.stringify(proposal.proposedBlocks)) return [{ ...base, actor, text: `sent the same terms back${note}`, tone: "amber" }];
			return [{ ...base, actor, text: `sent new times · ${slots[0]} → ${slots[1]}${note}`, tone: "amber" }];
		}
		case "task_rejected": {
			const rejection = db.rejections.find(r => r.id === meta.rejectionId);
			if (!rejection) break;
			const whose = rejection.rejectedBy === rejection.rejectedAssigneeId ? "" : ` ${first(db, rejection.rejectedAssigneeId)}'s changes`;
			return [{ ...base, actor, text: `declined${whose}: “${rejection.reason}”`, tone: "bad" }];
		}
		case "rejected_option_overridden":
			return [{ ...base, actor, text: `sent it again anyway: “${String(meta.overrideRejectedReason ?? "")}”`, tone: "amber" }];
		case "task_confirmed": {
			const changes = proposal && task && isChange(task, proposal, db.rejections);
			const partial = typeof meta.scheduledHours === "number" && proposal ? ` · agreed to ${hours(proposal.estimatedHours)}, ${hours(meta.scheduledHours)} fit` : "";
			return [{ ...base, actor, text: `${changes ? `accepted ${first(db, proposal!.proposedBy)}'s changes` : "accepted"}${partial}` }];
		}
		case "calendar_synced": {
			const retried = previous?.action === "calendar_sync_failed";
			const booked = proposal ? `booked ${hours(blockHours(proposal.proposedBlocks))} for ${first(db, proposal.assigneeId)} (${blockDays(proposal.proposedBlocks)})` : "booked the work blocks";
			const line: LedgerEvent = { ...base, actor: "Calendar", text: booked, tone: "ok" };
			return retried ? [{ ...base, id: `${entry.id}-retry`, actor, text: "retried the calendar" }, line] : [line];
		}
		case "calendar_sync_failed":
			return [{ ...base, actor: "Calendar", text: /simulated/i.test(entry.summary) ? "write failed (simulated outage)" : "write failed", tone: "bad" }];
		case "task_deleted":
			return [{ ...base, actor, text: "deleted the task" }];
		case "task_rescheduled":
			return [{ ...base, actor, text: "changed the booked terms" }];
		default:
			break;
	}
	const fullName = db.members.find(m => m.id === entry.actorId)?.name;
	const text = withoutVersions(fullName && entry.summary.startsWith(`${fullName} `) ? entry.summary.slice(fullName.length + 1) : entry.summary);
	return [{ ...base, actor, text }];
}

function statusOf(db: AppDatabase, task: Task | undefined, entries: AuditLogEntry[]): LedgerCard["status"] | null {
	if (!task) return entries.some(e => e.action === "task_deleted") ? { label: "Deleted", tone: "muted" } : null;
	const booked = blockHours(db.calendarEvents.filter(e => e.taskId === task.id));
	if (task.calendarEventIds.length > 0) {
		const agreed = bookedProposal(task, db.calendarEvents).estimatedHours;
		return booked + 0.01 < agreed ? { label: `Booked ${hours(booked)} of ${hours(agreed)}`, tone: "amber" } : { label: "Booked", tone: "ok" };
	}
	switch (task.status) {
		case "draft":
			return { label: "Draft", tone: "muted" };
		case "rejected":
			return { label: "Declined", tone: "bad" };
		case "sync_failed":
			return { label: "Calendar failed", tone: "bad" };
		case "confirmed":
			return { label: "Booked", tone: "ok" };
		case "pending_assignee":
			return { label: `Waiting on ${first(db, task.currentProposal.assigneeId)}`, tone: "wait" };
		case "counter_proposed":
			return { label: `Waiting on ${first(db, getAssignerId(task))}`, tone: "wait" };
	}
}

/** One card per task, most recent activity first; events inside a card oldest first. */
export function buildLedgerCards(db: AppDatabase): LedgerCard[] {
	const byTask = new Map<string, AuditLogEntry[]>();
	for (const entry of db.auditLog) {
		const taskIds = entry.taskId ? [entry.taskId] : entry.action === "meeting_ingested" && Array.isArray(entry.metadata?.taskIds) ? (entry.metadata.taskIds as string[]) : [];
		for (const id of taskIds) byTask.set(id, [...(byTask.get(id) ?? []), entry]);
	}
	const cards: LedgerCard[] = [];
	for (const [taskId, entries] of byTask) {
		const sorted = [...entries].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
		const task = db.tasks.find(t => t.id === taskId);
		const rejection = db.rejections.find(r => r.taskId === taskId);
		// A draft deleted before anyone decided anything leaves nothing worth auditing.
		if (!task && !rejection && !sorted.some(e => e.action === "task_deleted")) continue;
		cards.push({
			taskId,
			title: task?.title ?? rejection?.taskTitle ?? "Removed task",
			live: Boolean(task),
			status: statusOf(db, task, sorted),
			latest: sorted.at(-1)!.timestamp,
			events: sorted.flatMap((entry, i) => describeEntry(db, entry, task, sorted[i - 1]))
		});
	}
	return cards.sort((a, b) => b.latest.localeCompare(a.latest));
}

export function buildLedgerDeclines(db: AppDatabase): LedgerDecline[] {
	return [...db.rejections]
		.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
		.map(r => {
			const task = db.tasks.find(t => t.id === r.taskId);
			const assigner = task ? getAssignerId(task) : undefined;
			const termsOwner = r.rejectedBy === r.rejectedAssigneeId ? assigner : r.rejectedAssigneeId;
			const override = isRejectionOverridden(r, db.auditLog) ? db.auditLog.find(e => e.action === "rejected_option_overridden" && e.metadata?.priorRejectionId === r.id) : undefined;
			return {
				id: r.id,
				taskId: r.taskId,
				taskTitle: task?.title ?? r.taskTitle,
				live: Boolean(task),
				text: `${first(db, r.rejectedBy)} declined ${termsOwner && termsOwner !== r.rejectedBy ? `${first(db, termsOwner)}'s ` : ""}${hours(r.estimatedHours)} due ${day(r.rejectedDeadline)}`,
				reason: r.reason,
				...(override ? { override: { by: first(db, override.actorId), reason: String(override.metadata?.overrideRejectedReason ?? "") } } : {}),
				createdAt: r.createdAt
			};
		});
}
