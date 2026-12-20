import { randomUUID } from "node:crypto";
import { getCalendarAdapter, type CalendarAdapter } from "./calendar/adapter";
import { findOverlappingEvent, getBookedEvents, isSignedButUnbooked, planWorkBlocks } from "./calendar/scheduler";
import { checkRejectedReproposal } from "./rejectionGuard";
import { readDb, updateDb } from "./store";
import { canPropose, getAssignerId } from "./taskRoles";
import type { AppDatabase, AuditLogEntry, ProposedBlock, RejectionRecord, Task, TaskProposal, TaskStatus, TeamMember, WorkloadBreakdown } from "./types";
import { calculateMemberWorkload } from "./workload";

export { checkRejectedReproposal };

export class WorkflowError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
		readonly details?: Record<string, unknown>
	) {
		super(message);
		this.name = "WorkflowError";
	}
}

export async function runWorkflowRoute(handler: () => Promise<unknown>, successStatus = 200): Promise<Response> {
	const headers = { "Cache-Control": "no-store" };
	try {
		return Response.json(await handler(), { status: successStatus, headers });
	} catch (error) {
		if (error instanceof WorkflowError) {
			return Response.json({ code: error.code, message: error.message, ...error.details }, { status: error.status, headers });
		}
		const message = error instanceof Error ? error.message : "Unexpected workflow error.";
		return Response.json({ code: "INTERNAL_ERROR", message }, { status: 500, headers });
	}
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
	const body: unknown = await request.json().catch(() => undefined);
	if (!body || typeof body !== "object" || Array.isArray(body)) {
		throw new WorkflowError(400, "INVALID_INPUT", "Request body must be a JSON object.");
	}
	return body as Record<string, unknown>;
}

function badInput(message: string): WorkflowError {
	return new WorkflowError(400, "INVALID_INPUT", message);
}

function requireText(value: unknown, field: string): string {
	if (typeof value !== "string" || value.trim() === "") {
		throw badInput(`"${field}" is required.`);
	}
	return value.trim();
}

function optionalText(value: unknown, field: string): string | undefined {
	if (value === undefined || value === null) return undefined;
	if (typeof value !== "string") throw badInput(`"${field}" must be a string.`);
	return value.trim() === "" ? undefined : value.trim();
}

function requireIsoDate(value: unknown, field: string): string {
	if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
		throw badInput(`"${field}" must be a valid ISO-8601 date.`);
	}
	return new Date(value).toISOString();
}

function requireHours(value: unknown, field: string): number {
	if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
		throw badInput(`"${field}" must be a positive number of hours.`);
	}
	return value;
}

function requireMember(db: AppDatabase, id: unknown, field: string): TeamMember {
	const memberId = requireText(id, field);
	const member = db.members.find(m => m.id === memberId);
	if (!member || member.removed) throw badInput(`Unknown team member "${memberId}" for "${field}".`);
	return member;
}

function requireProposer(member: TeamMember, operation: string, task?: Task): void {
	if (!canPropose(member)) {
		throw new WorkflowError(403, "PM_ONLY", `Only a PM can ${operation}.`);
	}
	if (task && getAssignerId(task) !== member.id) throw new WorkflowError(403, "NOT_ASSIGNER", `Only the assigner can ${operation}.`);
}

function requireTask(db: AppDatabase, taskId: string): Task {
	const task = db.tasks.find(t => t.id === taskId);
	if (!task) throw new WorkflowError(404, "TASK_NOT_FOUND", `Task "${taskId}" was not found.`);
	return task;
}

function requireStatus(task: Task, allowed: TaskStatus[], operation: string): void {
	if (!allowed.includes(task.status)) {
		throw new WorkflowError(409, "INVALID_STATE", `Cannot ${operation} a task in "${task.status}" status (allowed: ${allowed.join(", ")}).`);
	}
}

function requireDependencies(db: AppDatabase, taskId: string, value: unknown): string[] {
	if (!Array.isArray(value) || value.some(id => typeof id !== "string")) {
		throw badInput('"dependsOnTaskIds" must be an array of task ids.');
	}
	for (const id of value as string[]) {
		if (id === taskId || !db.tasks.some(t => t.id === id)) {
			throw badInput(`Invalid dependency "${id}".`);
		}
	}
	return [...new Set(value as string[])];
}

function memberName(db: AppDatabase, id: string): string {
	return db.members.find(m => m.id === id)?.name ?? id;
}

function appendAudit(db: AppDatabase, entry: Omit<AuditLogEntry, "id">): void {
	db.auditLog.push({ id: `aud-${randomUUID()}`, ...entry });
}

function computeWorkload(db: AppDatabase, task: Task, member: TeamMember, deadline: string, hours: number, now: string): WorkloadBreakdown {
	return calculateMemberWorkload({
		member,
		deadline,
		newTaskHours: hours,
		calendarEvents: db.calendarEvents,
		tasks: db.tasks,
		now,
		excludeTaskId: task.id
	});
}

function buildProposal(params: {
	db: AppDatabase;
	task: Task;
	assignee: TeamMember;
	deadline: string;
	estimatedHours: number;
	proposedBy: string;
	note?: string;
	overrideRejectedReason?: string;
	now: string;
}): TaskProposal {
	const { db, task, assignee, deadline, estimatedHours, now } = params;
	const { blocks } = planWorkBlocks({
		db,
		member: assignee,
		estimatedHours,
		deadline,
		now,
		excludeTaskId: task.id
	});
	// A partial fit stays a human choice (the UI discloses it before signing); no fit at all is not.
	if (blocks.length === 0) {
		throw new WorkflowError(409, "NO_FREE_SLOTS", `${assignee.name} has no free time for this before the deadline. Choose a later deadline.`);
	}
	const maxVersion = Math.max(task.currentProposal.version, ...task.proposalHistory.map(p => p.version));
	return {
		version: maxVersion + 1,
		assigneeId: assignee.id,
		deadline,
		estimatedHours,
		proposedBlocks: blocks,
		proposedBy: params.proposedBy,
		...(params.note ? { note: params.note } : {}),
		...(params.overrideRejectedReason ? { overrideRejectedReason: params.overrideRejectedReason } : {}),
		createdAt: now
	};
}

/**
 * The signed blocks must still be bookable when they are accepted. They are part of the agreed
 * terms, so a problem is reported instead of silently moving them to other slots.
 */
function requireBookableBlocks(db: AppDatabase, task: Task, now: string): void {
	const { assigneeId, deadline, proposedBlocks } = task.currentProposal;
	if (proposedBlocks.length === 0 || Date.parse(deadline) <= Date.parse(now)) {
		throw new WorkflowError(409, "NO_FREE_SLOTS", "This proposal has no time left to book before its deadline. Send a counter-proposal with a later deadline.");
	}
	const clash = findOverlappingEvent(proposedBlocks, getBookedEvents(db, assigneeId, task.id));
	if (clash) {
		throw new WorkflowError(
			409,
			"SLOT_TAKEN",
			"These work blocks now overlap another booking. Send a counter-proposal to get new slots; you can keep the same hours and deadline if enough time is left.",
			{ conflictingTaskId: clash.taskId, start: clash.start, end: clash.end }
		);
	}
}

function blockHours(blocks: ProposedBlock[]): number {
	const ms = blocks.reduce((sum, b) => sum + Date.parse(b.end) - Date.parse(b.start), 0);
	return Math.round((ms / 3_600_000) * 100) / 100;
}

function applyProposal(task: Task, proposal: TaskProposal, status: TaskStatus): void {
	task.currentProposal = proposal;
	task.proposalHistory.push(proposal);
	task.status = status;
	task.updatedAt = proposal.createdAt;
}

export async function listTasks(params: { status?: string; assigneeId?: string; dbPath?: string }): Promise<Task[]> {
	const db = await readDb(params.dbPath);
	return db.tasks.filter(t => (!params.status || t.status === params.status) && (!params.assigneeId || t.currentProposal.assigneeId === params.assigneeId));
}

export async function createDraftTask(params: {
	actorId: string;
	title: string;
	description?: string;
	sourceQuote?: string;
	meetingId?: string;
	estimatedHours: number;
	assigneeId?: string;
	deadline?: string;
	dependsOnTaskIds?: string[];
	now?: string;
	dbPath?: string;
}): Promise<Task> {
	let created: Task | undefined;
	await updateDb(db => {
		const now = params.now ?? new Date().toISOString();
		const actor = requireMember(db, params.actorId, "actorId");
		requireProposer(actor, "create tasks");
		const id = `task-${randomUUID()}`;
		const task: Task = {
			id,
			meetingId: optionalText(params.meetingId, "meetingId") ?? "manual",
			title: requireText(params.title, "title"),
			description: optionalText(params.description, "description") ?? "",
			sourceQuote: optionalText(params.sourceQuote, "sourceQuote") ?? "",
			aiGenerated: false,
			dependsOnTaskIds: params.dependsOnTaskIds === undefined ? [] : requireDependencies(db, id, params.dependsOnTaskIds),
			status: "draft",
			currentProposal: {
				version: 0,
				assigneeId: params.assigneeId === undefined ? "" : requireMember(db, params.assigneeId, "assigneeId").id,
				deadline: params.deadline === undefined ? "" : requireIsoDate(params.deadline, "deadline"),
				estimatedHours: requireHours(params.estimatedHours, "estimatedHours"),
				proposedBlocks: [],
				proposedBy: actor.id,
				createdAt: now
			},
			proposalHistory: [],
			calendarEventIds: [],
			createdAt: now,
			updatedAt: now
		};
		db.tasks.push(task);
		appendAudit(db, {
			timestamp: now,
			actorId: actor.id,
			action: "task_drafted",
			taskId: id,
			summary: `${actor.name} manually drafted "${task.title}".`
		});
		created = task;
	}, params.dbPath);
	return created!;
}

export async function updateDraftTask(params: {
	taskId: string;
	actorId?: string;
	expectedUpdatedAt?: string;
	title?: string;
	description?: string;
	sourceQuote?: string;
	estimatedHours?: number;
	assigneeId?: string;
	deadline?: string;
	dependsOnTaskIds?: string[];
	now?: string;
	dbPath?: string;
}): Promise<Task> {
	let updated: Task | undefined;
	await updateDb(db => {
		const task = requireTask(db, requireText(params.taskId, "id"));
		if (params.actorId !== undefined) requireProposer(requireMember(db, params.actorId, "actorId"), "edit tasks", task);
		requireStatus(task, ["draft"], "edit");
		if (params.expectedUpdatedAt && task.updatedAt !== params.expectedUpdatedAt) {
			throw new WorkflowError(409, "STALE_DRAFT", "Draft changed in another session; review latest terms before saving.", { latestTask: structuredClone(task) });
		}
		if (params.title !== undefined) task.title = requireText(params.title, "title");
		if (params.description !== undefined) {
			task.description = optionalText(params.description, "description") ?? "";
		}
		if (params.sourceQuote !== undefined) {
			task.sourceQuote = optionalText(params.sourceQuote, "sourceQuote") ?? "";
		}
		if (params.estimatedHours !== undefined) {
			task.currentProposal.estimatedHours = requireHours(params.estimatedHours, "estimatedHours");
		}
		if (params.assigneeId !== undefined) {
			task.currentProposal.assigneeId = requireMember(db, params.assigneeId, "assigneeId").id;
		}
		if (params.deadline !== undefined) {
			task.currentProposal.deadline = requireIsoDate(params.deadline, "deadline");
		}
		if (params.dependsOnTaskIds !== undefined) {
			task.dependsOnTaskIds = requireDependencies(db, task.id, params.dependsOnTaskIds);
		}
		task.updatedAt = params.now ?? new Date().toISOString();
		updated = task;
	}, params.dbPath);
	return updated!;
}

export async function deleteDraftTask(params: { taskId: string; actorId?: string; now?: string; dbPath?: string }): Promise<void> {
	await updateDb(db => {
		const actor = params.actorId === undefined ? undefined : requireMember(db, params.actorId, "actorId");
		const task = requireTask(db, requireText(params.taskId, "id"));
		if (actor) requireProposer(actor, "delete tasks", task);
		requireStatus(task, ["draft", "rejected"], "delete");
		if (task.calendarEventIds.length > 0) {
			throw new WorkflowError(409, "HAS_LIVE_BOOKING", "This task still has live calendar blocks from a confirmed version and cannot be deleted directly.");
		}
		const dependentTaskIds = db.tasks.filter(t => t.dependsOnTaskIds.includes(task.id)).map(t => t.id);
		if (dependentTaskIds.length > 0) {
			throw new WorkflowError(409, "HAS_DEPENDENTS", "Other tasks depend on this task.", {
				dependentTaskIds
			});
		}
		db.tasks = db.tasks.filter(t => t.id !== task.id);
		if (task.status === "rejected") {
			const actorId = actor?.id ?? getAssignerId(task);
			appendAudit(db, {
				timestamp: params.now ?? new Date().toISOString(),
				actorId,
				action: "task_deleted",
				taskId: task.id,
				summary: `${memberName(db, actorId)} deleted declined task "${task.title}".`,
				metadata: { version: task.currentProposal.version }
			});
		}
	}, params.dbPath);
}

export async function proposeTask(params: {
	taskId: string;
	actorId: string;
	expectedUpdatedAt?: string;
	assigneeId: string;
	deadline: string;
	estimatedHours: number;
	note?: string;
	overrideRejectedReason?: string;
	title?: string;
	description?: string;
	dependsOnTaskIds?: string[];
	now?: string;
	dbPath?: string;
}): Promise<{ task: Task; workload: WorkloadBreakdown }> {
	let result: { task: Task; workload: WorkloadBreakdown } | undefined;
	await updateDb(db => {
		const now = params.now ?? new Date().toISOString();
		const task = requireTask(db, params.taskId);
		requireStatus(task, ["draft", "rejected"], "propose");
		if (params.expectedUpdatedAt && task.updatedAt !== params.expectedUpdatedAt) {
			throw new WorkflowError(409, "STALE_DRAFT", "Task changed in another session; review latest terms before submitting.", { latestTask: structuredClone(task) });
		}
		const actor = requireMember(db, params.actorId, "actorId");
		requireProposer(actor, "assign tasks", task);
		const assignee = requireMember(db, params.assigneeId, "assigneeId");
		if (actor.id === assignee.id) {
			throw badInput("The assigner and assignee must be different people.");
		}
		const deadline = requireIsoDate(params.deadline, "deadline");
		const estimatedHours = requireHours(params.estimatedHours, "estimatedHours");
		const title = params.title === undefined ? task.title : requireText(params.title, "title");
		const overrideReason = optionalText(params.overrideRejectedReason, "overrideRejectedReason");

		const workload = computeWorkload(db, task, assignee, deadline, estimatedHours, now);
		const check = checkRejectedReproposal({
			db,
			taskId: task.id,
			taskTitle: title,
			assigneeId: assignee.id,
			deadline,
			estimatedHours,
			availableHours: workload.availableHours,
			overrideRejectedReason: overrideReason
		});
		if (check.blocked) {
			throw new WorkflowError(409, check.code, check.message, {
				priorRejection: check.priorRejection,
				workload
			});
		}

		task.title = title;
		if (params.description !== undefined) {
			task.description = optionalText(params.description, "description") ?? "";
		}
		if (params.dependsOnTaskIds !== undefined) {
			task.dependsOnTaskIds = requireDependencies(db, task.id, params.dependsOnTaskIds);
		}
		const proposal = buildProposal({
			db,
			task,
			assignee,
			deadline,
			estimatedHours,
			proposedBy: actor.id,
			note: optionalText(params.note, "note"),
			overrideRejectedReason: check.overridden ? overrideReason : undefined,
			now
		});
		applyProposal(task, proposal, "pending_assignee");

		if (check.overridden) {
			appendAudit(db, {
				timestamp: now,
				actorId: actor.id,
				action: "rejected_option_overridden",
				taskId: task.id,
				summary: `${actor.name} re-proposed "${task.title}" to ${assignee.name} despite a prior rejection: ${overrideReason}`,
				metadata: {
					priorRejectionId: check.priorRejection?.id,
					overrideRejectedReason: overrideReason,
					version: proposal.version
				}
			});
		}
		appendAudit(db, {
			timestamp: now,
			actorId: actor.id,
			action: "task_proposed",
			taskId: task.id,
			summary: `${actor.name} proposed "${task.title}" to ${assignee.name} (v${proposal.version}, ${estimatedHours}h).`,
			metadata: { version: proposal.version, workloadStatus: workload.status }
		});
		result = { task, workload };
	}, params.dbPath);
	return result!;
}

export async function respondToProposal(params: {
	taskId: string;
	actorId: string;
	expectedVersion: number;
	action: "accept" | "counter" | "decline";
	newDeadline?: string;
	newEstimatedHours?: number;
	note?: string;
	reason?: string;
	now?: string;
	calendar?: CalendarAdapter;
	dbPath?: string;
}): Promise<{ task: Task; workload?: WorkloadBreakdown }> {
	let result: { task: Task; workload?: WorkloadBreakdown } | undefined;
	let toSync: Task | undefined;

	await updateDb(db => {
		const now = params.now ?? new Date().toISOString();
		const task = requireTask(db, params.taskId);
		const actor = requireMember(db, params.actorId, "actorId");
		if (!["accept", "counter", "decline"].includes(params.action)) {
			throw badInput('"action" must be one of accept, counter, decline.');
		}
		if (!Number.isInteger(params.expectedVersion)) {
			throw badInput('"expectedVersion" must be an integer.');
		}
		if (params.expectedVersion !== task.currentProposal.version) {
			throw new WorkflowError(409, "VERSION_CONFLICT", "Proposal version changed; please refresh before confirming.", { currentVersion: task.currentProposal.version });
		}
		requireStatus(task, ["pending_assignee", "counter_proposed"], "respond to");
		if (isSignedButUnbooked(task)) {
			throw new WorkflowError(409, "CONFIRMATION_IN_PROGRESS", "This version is already being confirmed.");
		}

		const proposal = task.currentProposal;
		const assignerId = getAssignerId(task);
		const responderId = task.status === "pending_assignee" ? proposal.assigneeId : assignerId;
		if (actor.id !== responderId) {
			throw new WorkflowError(403, "NOT_YOUR_TURN", `Only ${memberName(db, responderId)} can respond to v${proposal.version}.`);
		}
		const assignee = requireMember(db, proposal.assigneeId, "assigneeId");

		if (params.action === "accept") {
			requireBookableBlocks(db, task, now);
			const scheduledHours = blockHours(proposal.proposedBlocks);
			const missingHours = proposal.estimatedHours - scheduledHours;
			// Compare with a margin so rounding never reports a fully placed task as partial.
			const unplacedHours = missingHours > 0.01 ? Math.round(missingHours * 100) / 100 : 0;
			const accepterIsAssignee = actor.id === proposal.assigneeId;
			task.confirmedVersion = proposal.version;
			task.confirmedByAssigneeAt = accepterIsAssignee ? now : proposal.createdAt;
			task.confirmedByAssignerAt = accepterIsAssignee ? proposal.createdAt : now;
			task.updatedAt = now;
			appendAudit(db, {
				timestamp: now,
				actorId: actor.id,
				action: "task_confirmed",
				taskId: task.id,
				summary: `${actor.name} confirmed "${task.title}" (v${proposal.version}, ${proposal.estimatedHours}h)${
					unplacedHours > 0 ? `, accepting a partial booking: ${scheduledHours}h placed, ${unplacedHours}h unplaced` : ""
				}.`,
				metadata: {
					version: proposal.version,
					...(unplacedHours > 0 ? { scheduledHours, unplacedHours } : {})
				}
			});
			toSync = structuredClone(task);
			result = { task };
			return;
		}

		if (params.action === "counter") {
			const deadline = requireIsoDate(params.newDeadline, "newDeadline");
			const estimatedHours = params.newEstimatedHours === undefined ? proposal.estimatedHours : requireHours(params.newEstimatedHours, "newEstimatedHours");
			const workload = computeWorkload(db, task, assignee, deadline, estimatedHours, now);
			const counter = buildProposal({
				db,
				task,
				assignee,
				deadline,
				estimatedHours,
				proposedBy: actor.id,
				note: optionalText(params.note, "note"),
				now
			});
			applyProposal(task, counter, task.status === "pending_assignee" ? "counter_proposed" : "pending_assignee");
			appendAudit(db, {
				timestamp: now,
				actorId: actor.id,
				action: "task_counter_proposed",
				taskId: task.id,
				summary: `${actor.name} counter-proposed "${task.title}" (v${counter.version}: ${estimatedHours}h by ${deadline}).`,
				metadata: { fromVersion: proposal.version, version: counter.version, note: counter.note }
			});
			result = { task, workload };
			return;
		}

		const reason = requireText(params.reason, "reason");
		const workload = computeWorkload(db, task, assignee, proposal.deadline, proposal.estimatedHours, now);
		const rejection: RejectionRecord = {
			id: `rej-${randomUUID()}`,
			taskId: task.id,
			taskTitle: task.title,
			rejectedAssigneeId: assignee.id,
			rejectedDeadline: proposal.deadline,
			estimatedHours: proposal.estimatedHours,
			reason,
			rejectedBy: actor.id,
			workloadSnapshot: workload,
			createdAt: now
		};
		db.rejections.push(rejection);
		task.status = "rejected";
		task.updatedAt = now;
		appendAudit(db, {
			timestamp: now,
			actorId: actor.id,
			action: "task_rejected",
			taskId: task.id,
			summary: `${actor.name} declined "${task.title}" (v${proposal.version}): ${reason}`,
			metadata: {
				rejectionId: rejection.id,
				version: proposal.version,
				availableHours: workload.availableHours,
				estimatedHours: proposal.estimatedHours
			}
		});
		result = { task, workload };
	}, params.dbPath);

	if (!toSync) return result!;

	// Synced outside the DB transaction: the adapter writes through the same store queue.
	const calendar = params.calendar ?? getCalendarAdapter(params.dbPath);
	const confirmed = toSync;
	let outcome: { eventIds: string[] } | { error: string };
	try {
		outcome = await calendar.syncTaskBlocks({
			task: confirmed,
			blocks: confirmed.currentProposal.proposedBlocks
		});
	} catch (error) {
		outcome = { error: error instanceof Error ? error.message : "Calendar sync failed." };
	}

	await updateDb(db => {
		const now = params.now ?? new Date().toISOString();
		const task = requireTask(db, confirmed.id);
		const version = confirmed.currentProposal.version;
		if ("error" in outcome) {
			task.status = "sync_failed";
			task.syncError = outcome.error;
			appendAudit(db, {
				timestamp: now,
				actorId: params.actorId,
				action: "calendar_sync_failed",
				taskId: task.id,
				summary: `Calendar sync failed for "${task.title}" (v${version}): ${outcome.error}`,
				metadata: { version }
			});
		} else {
			task.status = "confirmed";
			task.calendarEventIds = outcome.eventIds;
			delete task.syncError;
			appendAudit(db, {
				timestamp: now,
				actorId: params.actorId,
				action: "calendar_synced",
				taskId: task.id,
				summary: `Synced ${outcome.eventIds.length} work block(s) for "${task.title}" (v${version}).`,
				metadata: { version, eventIds: outcome.eventIds }
			});
		}
		task.updatedAt = now;
		result = { task };
	}, params.dbPath);
	return result!;
}
