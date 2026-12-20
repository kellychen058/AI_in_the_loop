import type { DeskKind } from "@/lib/deskQueue";
import { getBookedAssigneeId } from "@/lib/deskQueue";
import { getAssignerId, getResponderId, isChange } from "@/lib/taskRoles";
import type { AppDatabase, Task, TaskProposal } from "@/lib/types";
import { blockDays, blockHours, firstName, formatDue, hoursText, type Tone } from "../ui";

export type StepState = "done" | "now" | "wait" | "todo" | "bad" | "partial";
export interface Step {
	label: string;
	state: StepState;
}

type Db = Pick<AppDatabase, "members" | "rejections" | "calendarEvents">;

export function previousProposal(task: Task, proposal: TaskProposal = task.currentProposal): TaskProposal | undefined {
	const index = task.proposalHistory.findIndex(p => p.version === proposal.version);
	return index > 0 ? task.proposalHistory[index - 1] : undefined;
}

const sameSlots = (a: TaskProposal, b: TaskProposal) => JSON.stringify(a.proposedBlocks) === JSON.stringify(b.proposedBlocks);

/** How a counter differs from the terms it answers: "terms", "times" only (e.g. after SLOT_TAKEN), or "none". */
export function changeKind(db: Db, task: Task, proposal: TaskProposal = task.currentProposal): "terms" | "times" | "none" | null {
	const prev = previousProposal(task, proposal);
	if (!prev || !isChange(task, proposal, db.rejections)) return null;
	if (prev.estimatedHours !== proposal.estimatedHours || prev.deadline !== proposal.deadline) return "terms";
	return sameSlots(prev, proposal) ? "none" : "times";
}

export function lastRejection(db: Db, task: Task) {
	return db.rejections.filter(r => r.taskId === task.id).at(-1);
}

export function liveBlocks(db: Db, task: Task) {
	return db.calendarEvents.filter(e => e.taskId === task.id && e.kind === "work_block").map(e => ({ start: e.start, end: e.end }));
}

/** Booked = live calendar blocks (always win over a later unfinished proposal) or a confirmed task. */
export function isBooked(task: Task): boolean {
	return task.status === "confirmed" || task.calendarEventIds.length > 0;
}

export function bookedProposal(task: Task): TaskProposal {
	return task.proposalHistory.find(p => p.version === task.confirmedVersion) ?? task.currentProposal;
}

function you(db: Db, viewerId: string, id: string | undefined): string {
	return id === viewerId ? "You" : firstName(db.members, id);
}

function proposedLabel(db: Db, task: Task, proposal: TaskProposal, viewerId: string): string {
	const who = you(db, viewerId, proposal.proposedBy);
	const kind = changeKind(db, task, proposal);
	return kind === null ? `${who} proposed` : kind === "times" ? `${who} proposed new times` : `${who} proposed changes`;
}

const agrees = (name: string) => (name === "You" ? "You agree" : `${name} agrees`);
const agreed = (name: string) => `${name} agreed`;

/**
 * Steps and the one next-action sentence for the task card.
 * `fit` is the hours placed for the current terms (live preview for drafts, frozen blocks otherwise).
 */
export function describeTask(db: Db, task: Task, viewerId: string, opts: { assigneeId?: string; placedHours?: number; deadline?: string } = {}): { steps: Step[]; hint: string } {
	const assignerId = getAssignerId(task);
	const proposal = task.currentProposal;

	if (isBooked(task)) {
		const booked = bookedProposal(task);
		const ownerId = getBookedAssigneeId(task);
		const accepter = booked.proposedBy === ownerId ? assignerId : ownerId;
		const hours = blockHours(liveBlocks(db, task));
		const missing = booked.estimatedHours - hours;
		const partial = missing > 0.01;
		const where = ownerId === viewerId ? "your calendar" : `${firstName(db.members, ownerId)}'s calendar`;
		return {
			steps: [
				{ label: proposedLabel(db, task, booked, viewerId), state: "done" },
				{ label: agreed(you(db, viewerId, accepter)), state: "done" },
				partial ? { label: `Booked ${hoursText(hours)} of ${hoursText(booked.estimatedHours)}`, state: "partial" } : { label: "Booked", state: "done" }
			],
			hint: `Booked ${hoursText(hours)} on ${where} (${blockDays(liveBlocks(db, task))}).${partial ? ` ${hoursText(missing)} didn't fit before the deadline and stays unbooked.` : ""}${task.status === "rejected" ? " A later change was declined." : ""}`
		};
	}

	if (task.status === "draft" && viewerId !== assignerId) {
		return {
			steps: [
				{ label: `${firstName(db.members, assignerId)} proposes`, state: "wait" },
				{ label: "Teammate agrees", state: "todo" },
				{ label: "Calendar books", state: "todo" }
			],
			hint: `${firstName(db.members, assignerId)} is still drafting this.`
		};
	}

	if (task.status === "draft" || task.status === "rejected") {
		const assigneeId = opts.assigneeId ?? proposal.assigneeId;
		const other = assigneeId ? firstName(db.members, assigneeId) : "Teammate";
		if (task.status === "rejected" && viewerId !== assignerId) {
			return {
				steps: [
					{ label: proposedLabel(db, task, proposal, viewerId), state: "done" },
					{ label: `${you(db, viewerId, lastRejection(db, task)?.rejectedBy)} declined`, state: "bad" },
					{ label: "Calendar books", state: "todo" }
				],
				hint: `Declined. It's back with ${firstName(db.members, assignerId)}.`
			};
		}
		const steps: Step[] = [
			{ label: task.status === "rejected" ? "You revise" : "You propose", state: "now" },
			{ label: agrees(other), state: "todo" },
			{ label: "Calendar books", state: "todo" }
		];
		if (opts.placedHours === 0 && assigneeId) {
			return { steps, hint: `No free time fits before ${formatDue(opts.deadline ?? proposal.deadline)}. Pick a later deadline or someone else.` };
		}
		if (task.status === "rejected") {
			const r = lastRejection(db, task);
			const who = r && r.rejectedBy === viewerId ? `You declined ${firstName(db.members, r.rejectedAssigneeId)}'s changes` : `${firstName(db.members, r?.rejectedBy)} declined`;
			return { steps, hint: `${who}. Change the terms or the person — or give a reason to resend the same or tighter terms.` };
		}
		return { steps, hint: "Check hours, pick who does it, then send. Nothing is booked until both sides agree." };
	}

	// The other party responds; after acceptance the same rule names who agreed.
	const responderId = proposal.proposedBy === proposal.assigneeId ? assignerId : proposal.assigneeId;
	const proposer = firstName(db.members, proposal.proposedBy);
	const first = { label: proposedLabel(db, task, proposal, viewerId), state: "done" as const };

	if (task.status === "sync_failed") {
		return {
			steps: [first, { label: agreed(you(db, viewerId, responderId)), state: "done" }, { label: "Calendar failed", state: "bad" }],
			hint: "Both sides agreed, but the calendar write failed, so nothing is booked yet."
		};
	}
	if (task.confirmedVersion === proposal.version) {
		return { steps: [first, { label: agreed(you(db, viewerId, responderId)), state: "done" }, { label: "Calendar books", state: "now" }], hint: "Both sides agreed. Writing to the calendar…" };
	}

	const mine = responderId === viewerId;
	const steps: Step[] = [first, { label: agrees(you(db, viewerId, responderId)), state: mine ? "now" : "wait" }, { label: "Calendar books", state: "todo" }];
	if (!mine) return { steps, hint: `Waiting for ${firstName(db.members, responderId)} to accept, ask for changes, or decline.` };

	const placed = opts.placedHours ?? blockHours(proposal.proposedBlocks);
	if (placed + 0.01 < proposal.estimatedHours) {
		return { steps, hint: `Only ${hoursText(placed)} fit before ${formatDue(proposal.deadline)}. Agree and book what fits, or ask ${proposer} for a later deadline.` };
	}
	const kind = changeKind(db, task);
	if (kind === "times") {
		const where = proposal.assigneeId === viewerId ? "your calendar" : `${firstName(db.members, proposal.assigneeId)}'s calendar`;
		return { steps, hint: `The times you proposed were taken on ${where}. Same hours and deadline; only the times moved.` };
	}
	if (kind === "none") return { steps, hint: `${proposer} sent your terms back unchanged. Accept to book them, ask for changes, or decline.` };
	if (kind === "terms") return { steps, hint: `${proposer} changed the terms. Accept to book them, ask for different changes, or decline.` };
	return { steps, hint: "Accept to book it, ask for changes, or decline. Nothing is booked until you accept." };
}

/** One plain status for a Desk row. */
export function queueLabel(db: Db, task: Task, kind: DeskKind, viewerId: string): { text: string; tone: Tone } {
	const name = (id: string | undefined) => firstName(db.members, id);
	switch (kind) {
		case "draft":
			return task.currentProposal.assigneeId ? { text: `Draft · for ${name(task.currentProposal.assigneeId)}`, tone: "wait" } : { text: "Draft · choose who", tone: "wait" };
		case "respond": {
			const kind = changeKind(db, task);
			const who = name(task.currentProposal.proposedBy);
			if (kind === null) return { text: `From ${who} · respond`, tone: "wait" };
			return { text: kind === "times" ? `${who} sent new times · respond` : `${who} asked for changes · respond`, tone: "amber" };
		}
		case "declined": {
			const r = lastRejection(db, task);
			return r && r.rejectedBy === viewerId
				? { text: `You declined ${name(r.rejectedAssigneeId)}'s changes · revise`, tone: "bad" }
				: { text: `${name(r?.rejectedBy)} declined · revise`, tone: "bad" };
		}
		case "sync_failed":
			return { text: "Calendar failed · retry", tone: "bad" };
		case "waiting":
			return { text: `Waiting on ${name(getResponderId(task))}`, tone: "muted" };
		case "signing":
			return { text: "Booking…", tone: "muted" };
		case "booked": {
			const ownerId = getBookedAssigneeId(task);
			const hours = blockHours(liveBlocks(db, task));
			const agreedHours = bookedProposal(task).estimatedHours;
			const partial = hours + 0.01 < agreedHours ? `Booked ${hoursText(hours)} of ${hoursText(agreedHours)}` : "";
			if (task.status === "rejected") return { text: `${ownerId === viewerId ? "Booked" : name(ownerId)} · later change declined`, tone: "amber" };
			if (ownerId === viewerId) return { text: partial || "Booked", tone: partial ? "amber" : "muted" };
			return { text: partial ? `${name(ownerId)} · ${partial.toLowerCase()}` : name(ownerId), tone: partial ? "amber" : "muted" };
		}
	}
}
