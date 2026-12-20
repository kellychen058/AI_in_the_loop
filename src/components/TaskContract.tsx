"use client";

import { getReservedEvents } from "@/lib/calendar/scheduler";
import { getBookedAssigneeId } from "@/lib/deskQueue";
import { describeSlots } from "@/lib/ledger";
import { pickReassignmentAlternative, type ReassignmentCandidate } from "@/lib/reassignment";
import { computeUnlockLevers } from "@/lib/rejectionGuard";
import { canPropose, getAssignerId, getResponderId } from "@/lib/taskRoles";
import type { AppDatabase, AssignmentSuggestion, Role, Task, WorkloadBreakdown } from "@/lib/types";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CheckIcon, RefreshIcon, SparkleIcon } from "./Icons";
import { MiniCalendarStrip } from "./MiniCalendarStrip";
import { hasDistinctScope, ScopeLine, SourceQuote, StepTracker, TermsInputs } from "./task-contract/parts";
import { bookedProposal, changeKind, describeTask, isBooked, liveBlocks, previousProposal } from "./task-contract/status";
import { useTaskWorkload } from "./task-contract/useTaskWorkload";
import {
	apiFetch,
	Banner,
	blockHours,
	buttonClass,
	defaultDeadline,
	errorText,
	firstName,
	formatDay,
	formatDue,
	fromDateInput,
	hoursText,
	inputClass,
	memberName,
	Spinner,
	toDateInput,
	TONE_TEXT,
	type Tone
} from "./ui";

const DECLINE_CHIPS = ["Overloaded this week", "Missing a prerequisite", "Better fit for someone else"] as const;
const ROLE: Record<Role, string> = { pm: "PM", designer: "Designer", engineer: "Engineer" };

function workloadText(b: WorkloadBreakdown): { text: string; tone: Tone } {
	if (b.remainingAfterTask < 0) return { text: `${hoursText(-b.remainingAfterTask)} over`, tone: "bad" };
	return { text: b.status === "near_capacity" ? `${hoursText(b.remainingAfterTask)} left · tight` : `${hoursText(b.remainingAfterTask)} left`, tone: b.status === "near_capacity" ? "amber" : "ok" };
}

export function TaskContract({
	task,
	db,
	currentUserId,
	onSelectTask,
	onDone
}: {
	task: Task;
	db: AppDatabase;
	currentUserId: string;
	onSelectTask?: (taskId: string) => void;
	onDone: (message: string, tone?: "success" | "error") => Promise<void>;
}) {
	const members = db.members;
	const assignerId = getAssignerId(task);
	const isAssigner = assignerId === currentUserId && canPropose(members.find(m => m.id === currentUserId));
	const booked = isBooked(task);
	const isEditable = (task.status === "draft" || task.status === "rejected") && isAssigner && !booked;
	const canRespond = !booked && getResponderId(task) === currentUserId && task.confirmedVersion !== task.currentProposal.version;
	const proposal = task.currentProposal;
	const meeting = db.meetings.find(m => m.id === task.meetingId);

	// Editor state survives the 3s polls because the component is keyed by task.id.
	const [title, setTitle] = useState(task.title);
	const [description, setDescription] = useState(task.description);
	const [scopeOpen, setScopeOpen] = useState(false);
	const [hours, setHours] = useState(String(proposal.estimatedHours));
	const [assigneeId, setAssigneeId] = useState(proposal.assigneeId);
	const [deadlineInput, setDeadlineInput] = useState(toDateInput(proposal.deadline || defaultDeadline()));
	const [dirty, setDirty] = useState(false);
	const [editBaselineUpdatedAt, setEditBaselineUpdatedAt] = useState(task.updatedAt);
	const [suggestionResult, setSuggestionResult] = useState<{ key: string; data: AssignmentSuggestion } | null>(null);
	const suggestionRequestRef = useRef<{ key: string; controller: AbortController } | null>(null);
	const [overrideReason, setOverrideReason] = useState("");
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [blockingDependentIds, setBlockingDependentIds] = useState<string[]>([]);
	const [livePlaced, setLivePlaced] = useState<number | null>(null);

	const [panel, setPanel] = useState<null | "counter" | "decline">(null);
	const [counterHours, setCounterHours] = useState(String(proposal.estimatedHours));
	const [counterDeadlineInput, setCounterDeadlineInput] = useState(toDateInput(proposal.deadline));
	const [counterNote, setCounterNote] = useState("");
	const [declineReason, setDeclineReason] = useState("");
	const [slotTaken, setSlotTaken] = useState(false);

	const [busy, setBusy] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [staleBanner, setStaleBanner] = useState<string | null>(null);

	useEffect(() => {
		if (!dirty) {
			setTitle(task.title);
			setDescription(task.description);
			setHours(String(task.currentProposal.estimatedHours));
			setAssigneeId(task.currentProposal.assigneeId);
			setDeadlineInput(toDateInput(task.currentProposal.deadline || defaultDeadline()));
			setEditBaselineUpdatedAt(task.updatedAt);
		}
	}, [task, dirty]);

	useEffect(() => {
		if (panel === null) {
			setCounterHours(String(task.currentProposal.estimatedHours));
			setCounterDeadlineInput(toDateInput(task.currentProposal.deadline));
		}
	}, [task.currentProposal.deadline, task.currentProposal.estimatedHours, panel]);

	const counterOpen = panel === "counter";
	// An untouched counter date keeps the exact deadline instead of re-deriving 18:00 local.
	const counterDeadline = counterDeadlineInput === toDateInput(proposal.deadline) ? proposal.deadline : counterDeadlineInput ? fromDateInput(counterDeadlineInput) : "";
	const activeDeadline = isEditable ? (deadlineInput ? fromDateInput(deadlineInput) : "") : counterOpen ? counterDeadline : proposal.deadline;
	const activeHours = isEditable ? Number(hours) : counterOpen ? Number(counterHours) : proposal.estimatedHours;
	const activeAssigneeId = isEditable ? assigneeId : booked ? getBookedAssigneeId(task, db.calendarEvents) : proposal.assigneeId;
	const hoursValid = Number.isFinite(activeHours) && activeHours > 0;

	// Compare values, not object identity: unchanged /api/state polls keep a valid suggestion.
	const suggestionContext = {
		taskId: task.id,
		currentUserId,
		title,
		description,
		hours: activeHours,
		deadline: activeDeadline,
		assigneeId: activeAssigneeId,
		serverTask: task,
		rejections: db.rejections.filter(record => record.taskId === task.id)
	};
	const suggestionKey = JSON.stringify(suggestionContext);
	const suggestionKeyRef = useRef(suggestionKey);
	const suggestion = suggestionResult?.key === suggestionKey ? suggestionResult.data : null;

	useLayoutEffect(() => {
		suggestionKeyRef.current = suggestionKey;
		// Clearing mismatched results also prevents A → B → A from reviving an old A result.
		setSuggestionResult(result => (result?.key === suggestionKey ? result : null));
		const request = suggestionRequestRef.current;
		if (request && request.key !== suggestionKey) {
			request.controller.abort();
			suggestionRequestRef.current = null;
			setBusy(current => (current === "suggest" ? null : current));
		}
	}, [suggestionKey]);

	useEffect(
		() => () => {
			suggestionRequestRef.current?.controller.abort();
			suggestionRequestRef.current = null;
		},
		[]
	);

	const workloadData = useTaskWorkload({ deadline: activeDeadline, estimatedHours: activeHours, taskId: task.id, tasks: db.tasks, calendarEvents: db.calendarEvents });
	const breakdownByMember = useMemo(() => new Map((workloadData?.breakdowns ?? []).map(b => [b.memberId, b])), [workloadData]);
	const eligibleMembers = useMemo(() => members.filter(m => !m.removed && m.id !== currentUserId), [members, currentUserId]);
	const selectedBreakdown = activeAssigneeId ? breakdownByMember.get(activeAssigneeId) : undefined;

	const leversFor = (memberId: string) => {
		const b = breakdownByMember.get(memberId);
		if (!b || !activeDeadline || !hoursValid) return null;
		return computeUnlockLevers({
			rejections: db.rejections,
			taskId: task.id,
			taskTitle: title,
			assigneeId: memberId,
			deadline: activeDeadline,
			estimatedHours: activeHours,
			availableHours: b.availableHours
		});
	};
	const unlockLevers = isEditable && activeAssigneeId ? leversFor(activeAssigneeId) : null;

	const alternativePick = useMemo(() => {
		if (!workloadData) return null;
		const candidates = eligibleMembers.map(m => ({ member: m, breakdown: breakdownByMember.get(m.id) })).filter((x): x is ReassignmentCandidate => Boolean(x.breakdown));
		return pickReassignmentAlternative({
			candidates,
			currentAssigneeId: activeAssigneeId || undefined,
			rejections: db.rejections,
			taskId: task.id,
			taskTitle: title,
			deadline: activeDeadline,
			estimatedHours: activeHours
		});
	}, [eligibleMembers, breakdownByMember, activeAssigneeId, db.rejections, task.id, title, activeDeadline, activeHours, workloadData]);

	function markDirty<T>(setter: (v: T) => void) {
		return (v: T) => {
			if (!dirty) setEditBaselineUpdatedAt(task.updatedAt);
			setter(v);
			setDirty(true);
			setError(null);
			setStaleBanner(null);
		};
	}

	function pickMember(id: string) {
		markDirty(setAssigneeId)(id);
		setOverrideReason("");
	}

	async function askAi() {
		if (!hoursValid || !activeDeadline || !title.trim()) {
			setError("Hours and a deadline are needed for a suggestion.");
			return;
		}
		suggestionRequestRef.current?.controller.abort();
		const request = { key: suggestionKey, controller: new AbortController() };
		suggestionRequestRef.current = request;
		const isCurrent = () => suggestionRequestRef.current === request && suggestionKeyRef.current === request.key && !request.controller.signal.aborted;
		setBusy("suggest");
		setSuggestionResult(null);
		setError(null);
		try {
			const res = await apiFetch<AssignmentSuggestion>("/api/tasks/suggest", {
				method: "POST",
				body: { taskId: task.id, excludeMemberId: currentUserId, title, description, estimatedHours: activeHours, deadline: activeDeadline },
				signal: request.controller.signal
			});
			// Abort alone is insufficient when a response has already arrived or ignores cancellation.
			if (!isCurrent()) return;
			if (!res.ok) {
				setError(errorText(res));
				return;
			}
			const nextAssigneeId = res.data.suggestedAssigneeId && res.data.suggestedAssigneeId !== currentUserId ? res.data.suggestedAssigneeId : activeAssigneeId;
			const nextDeadlineInput = res.data.suggestedDeadline ? toDateInput(res.data.suggestedDeadline) : deadlineInput;
			// Keep the fresh explanation attached to the terms this response applies to the editor.
			const appliedKey = JSON.stringify({ ...suggestionContext, assigneeId: nextAssigneeId, deadline: res.data.suggestedDeadline ? fromDateInput(nextDeadlineInput) : activeDeadline });
			if (res.data.suggestedAssigneeId && res.data.suggestedAssigneeId !== currentUserId) pickMember(res.data.suggestedAssigneeId);
			if (res.data.suggestedDeadline) markDirty(setDeadlineInput)(nextDeadlineInput);
			setSuggestionResult({ key: appliedKey, data: res.data });
		} catch {
			if (isCurrent()) setError("Could not load an AI suggestion. Please try again.");
		} finally {
			// An obsolete request must not clear the newer request's loading state.
			if (suggestionRequestRef.current === request) {
				suggestionRequestRef.current = null;
				setBusy(current => (current === "suggest" ? null : current));
			}
		}
	}

	async function saveDraft() {
		setBusy("save");
		setError(null);
		const res = await apiFetch<{ task: Task }>("/api/tasks", {
			method: "PATCH",
			body: {
				id: task.id,
				actorId: currentUserId,
				expectedUpdatedAt: editBaselineUpdatedAt,
				title,
				description,
				...(hoursValid ? { estimatedHours: activeHours } : {}),
				...(assigneeId ? { assigneeId } : {}),
				...(activeDeadline ? { deadline: activeDeadline } : {})
			}
		});
		setBusy(null);
		if (res.status === 409 && res.data.code === "STALE_DRAFT") {
			setStaleBanner("Someone changed this draft in another tab. Check the latest terms, or save again to overwrite.");
			setEditBaselineUpdatedAt(task.updatedAt);
			return;
		}
		if (!res.ok) return setError(errorText(res));
		setDirty(false);
		setScopeOpen(false);
		if (res.data.task?.updatedAt) setEditBaselineUpdatedAt(res.data.task.updatedAt);
		await onDone("Draft saved.");
	}

	async function submitProposal() {
		setBusy("propose");
		setError(null);
		const res = await apiFetch<{ task: Task }>(`/api/tasks/${encodeURIComponent(task.id)}/propose`, {
			method: "POST",
			body: {
				actorId: currentUserId,
				expectedUpdatedAt: editBaselineUpdatedAt,
				assigneeId,
				deadline: activeDeadline,
				estimatedHours: activeHours,
				title,
				description,
				...(overrideReason.trim() ? { overrideRejectedReason: overrideReason.trim() } : {})
			}
		});
		setBusy(null);
		if (res.status === 409 && res.data.code === "STALE_DRAFT") {
			setStaleBanner("Someone changed this task in another tab. Check the latest terms before sending.");
			setEditBaselineUpdatedAt(task.updatedAt);
			return;
		}
		if (!res.ok) return setError(errorText(res));
		setDirty(false);
		setOverrideReason("");
		await onDone(`Sent to ${firstName(members, assigneeId)}. Nothing is booked until both sides agree.`);
	}

	async function deleteTask() {
		setBusy("delete");
		setError(null);
		setBlockingDependentIds([]);
		const query = new URLSearchParams({ id: task.id, actorId: currentUserId });
		const res = await apiFetch<{ dependentTaskIds?: string[] }>(`/api/tasks?${query}`, { method: "DELETE" });
		setBusy(null);
		setConfirmDelete(false);
		if (!res.ok) {
			if (Array.isArray(res.data.dependentTaskIds)) setBlockingDependentIds(res.data.dependentTaskIds);
			setError(res.data.code === "HAS_DEPENDENTS" ? "Can't delete: other tasks depend on this one." : errorText(res));
			return;
		}
		await onDone(`Deleted "${task.title}".`);
	}

	async function respond(action: "accept" | "counter" | "decline") {
		setBusy(action);
		setError(null);
		const body: Record<string, unknown> = { actorId: currentUserId, expectedVersion: proposal.version, action };
		if (action === "counter") {
			body.newDeadline = counterDeadline;
			body.newEstimatedHours = Number(counterHours);
			body.note = counterNote;
		} else if (action === "decline") {
			body.reason = declineReason;
		}
		const res = await apiFetch<{ task: Task }>(`/api/tasks/${encodeURIComponent(task.id)}/respond`, { method: "POST", body });
		setBusy(null);
		if (res.status === 409 && res.data.code === "VERSION_CONFLICT") {
			setStaleBanner("New terms arrived while you were looking. Review them before you respond.");
			return;
		}
		if (res.status === 409 && res.data.code === "SLOT_TAKEN") {
			setSlotTaken(true);
			setPanel("counter");
			return;
		}
		if (!res.ok) return setError(errorText(res));
		setPanel(null);
		setCounterNote("");
		setDeclineReason("");
		setSlotTaken(false);
		const updated = res.data.task;
		const other = firstName(members, proposal.proposedBy);
		if (action === "decline") await onDone(`Declined. ${other} will see your reason.`);
		else if (action === "counter") await onDone(`Sent your terms to ${other}.`);
		else if (updated.status === "sync_failed") await onDone("Agreed, but the calendar write failed. Retry from the task.", "error");
		else await onDone(`Agreed. Booked ${hoursText(blockHours(updated.currentProposal.proposedBlocks))} on ${firstName(members, updated.currentProposal.assigneeId)}'s calendar.`);
	}

	async function retrySync() {
		setBusy("retry");
		setError(null);
		const res = await apiFetch<{ task: Task }>(`/api/tasks/${encodeURIComponent(task.id)}/retry-sync`, { method: "POST", body: { actorId: currentUserId } });
		setBusy(null);
		if (!res.ok) return setError(errorText(res));
		await onDone("Calendar booked.");
	}

	const frozenPlaced = blockHours(proposal.proposedBlocks);
	const { steps, hint } = describeTask(db, task, currentUserId, {
		assigneeId: isEditable ? assigneeId : undefined,
		placedHours: isEditable ? (livePlaced ?? undefined) : frozenPlaced,
		deadline: activeDeadline
	});

	const meIsAssignee = proposal.assigneeId === currentUserId;
	const termsProposal = booked ? bookedProposal(task, db.calendarEvents) : proposal;
	const counterparty = activeAssigneeId === currentUserId ? ` · from ${memberName(members, assignerId)}` : activeAssigneeId ? ` · for ${memberName(members, activeAssigneeId)}` : "";
	const shownDescription = isEditable ? description : task.description;
	const scopeVisible = hasDistinctScope({ ...task, title }, shownDescription);
	const bookedPartial = booked && blockHours(liveBlocks(db, task)) + 0.01 < termsProposal.estimatedHours;

	// Workload sentence for the preview header (the full agreed hours count, even if only part fits).
	const partialFit = !isEditable && !booked && frozenPlaced + 0.01 < proposal.estimatedHours;
	let note: { text: string; tone: Tone } | undefined;
	if (selectedBreakdown) {
		const left = selectedBreakdown.remainingAfterTask;
		const name = firstName(members, activeAssigneeId);
		const amount = left < 0 ? `${meIsAssignee ? "" : `${name} `}${hoursText(-left)} over workload` : `${meIsAssignee ? "" : `${name} has `}${hoursText(left)} workload left`;
		const all = partialFit && meIsAssignee && !counterOpen ? ` if you take all ${hoursText(proposal.estimatedHours)}` : "";
		note = { text: amount + all, tone: left < 0 ? "amber" : workloadText(selectedBreakdown).tone };
	}

	const previous = previousProposal(task);
	const change = !isEditable && !booked && task.status !== "sync_failed" ? changeKind(db, task) : null;
	const showChange = change !== null;
	const zeroFit = isEditable && Boolean(assigneeId) && livePlaced === 0;
	const sendBlocked = Boolean(unlockLevers?.isBlocked) && !overrideReason.trim();
	const bestFit = alternativePick?.best;
	const simulated = /simulated/i.test(task.syncError ?? "");

	const stripTitle = (name: string) => (name === "You" ? "your week" : `${name}'s week`);
	const assigneeLabel = activeAssigneeId === currentUserId ? "You" : firstName(members, activeAssigneeId);

	return (
		<article className="overflow-hidden rounded-xl border border-[#E5E2DC] bg-white shadow-sm">
			<StepTracker
				steps={steps}
				hint={
					counterOpen
						? slotTaken
							? `The slots in this proposal were taken. Review the new times and send them to ${firstName(members, proposal.proposedBy)}.`
							: `Send ${firstName(members, proposal.proposedBy)} different hours or a different deadline. Nothing is booked until both agree.`
						: panel === "decline"
							? meIsAssignee
								? `Declining sends the task back to ${firstName(members, proposal.proposedBy)} with your reason. Nothing gets booked.`
								: `Declining keeps nothing booked; the task comes back to you to revise.`
							: hint
				}
			/>

			<div className="space-y-4 p-4 sm:p-5">
				<div>
					{isEditable ? (
						<input
							aria-label="Task title"
							placeholder="Task title"
							value={title}
							onChange={e => markDirty(setTitle)(e.target.value)}
							className="-mx-1.5 w-[calc(100%+12px)] rounded-md border border-dashed border-x-transparent border-b-[#A8A29E] border-t-transparent px-1.5 py-0.5 text-lg font-bold tracking-tight text-[#111827] hover:border-solid hover:border-[#D1CCC2] focus:border-solid focus:border-[#111827] focus:outline-none"
						/>
					) : (
						<h2 className="text-lg font-bold tracking-tight text-[#111827]">{task.title}</h2>
					)}
					{!isEditable ? (
						<p className="mt-0.5 text-sm text-[#111827]">
							{counterOpen ? `${firstName(members, proposal.proposedBy)}'s terms: ` : ""}
							<b className="font-mono">{hoursText(termsProposal.estimatedHours)}</b>
							{bookedPartial ? " agreed" : ""} · due {formatDue(termsProposal.deadline)}
							{counterOpen ? "" : counterparty}
						</p>
					) : null}
					<SourceQuote task={task} meeting={meeting} />
				</div>

				{isEditable && scopeOpen ? (
					<label className="block text-[11px] font-semibold text-[#57534E]">
						Scope
						<textarea
							className={`${inputClass} mt-1 text-xs font-normal`}
							rows={2}
							value={description}
							onChange={e => markDirty(setDescription)(e.target.value)}
							placeholder="What exactly should be delivered?"
						/>
					</label>
				) : scopeVisible ? (
					<ScopeLine description={shownDescription} onEdit={isEditable ? () => setScopeOpen(true) : undefined} />
				) : isEditable ? (
					<button type="button" onClick={() => setScopeOpen(true)} className="-mt-2 text-[11px] font-semibold text-[#57534E] underline underline-offset-2">
						Add scope
					</button>
				) : null}

				{proposal.overrideRejectedReason && !isEditable && !booked ? (
					<p className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#78350F]">
						<b>Why {firstName(members, proposal.proposedBy)} sent this again:</b> {proposal.overrideRejectedReason}
					</p>
				) : null}

				{showChange && previous ? (
					<div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#78350F]">
						{change === "none" ? (
							<b>{firstName(members, proposal.proposedBy)} sent your terms back unchanged.</b>
						) : change === "times" ? (
							<>
								<b>{firstName(members, proposal.proposedBy)} kept the terms; only the times changed:</b>{" "}
								<span className="font-mono">
									<s>{describeSlots(previous.proposedBlocks)}</s> → {describeSlots(proposal.proposedBlocks)}
								</span>
							</>
						) : (
							<>
								<b>{firstName(members, proposal.proposedBy)} changed</b>
								{previous.estimatedHours !== proposal.estimatedHours ? (
									<>
										{" "}
										hours <s>{hoursText(previous.estimatedHours)}</s> → <b>{hoursText(proposal.estimatedHours)}</b>
									</>
								) : null}
								{previous.deadline !== proposal.deadline ? (
									<>
										{previous.estimatedHours !== proposal.estimatedHours ? "," : ""} due <s>{formatDue(previous.deadline)}</s> → <b>{formatDue(proposal.deadline)}</b>
									</>
								) : null}
							</>
						)}
						{proposal.note ? <span className="text-[#57534E]"> “{proposal.note}”</span> : null}
					</div>
				) : !isEditable && !booked && proposal.note && !showChange ? (
					<p className="rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-2 text-xs text-[#111827]">
						<b>Note from {firstName(members, proposal.proposedBy)}:</b> {proposal.note}
					</p>
				) : null}

				{task.status === "sync_failed" && !booked ? (
					<Banner tone="error">
						{simulated ? (
							<>
								<b>Calendar unavailable (simulated outage).</b> {db.settings.simulateCalendarFailure ? "Press “Turn off” in the red bar, then retry." : "The outage is over — retry to book it."}
							</>
						) : (
							<>
								<b>Calendar write failed:</b> {task.syncError ?? "the calendar returned an error."} Retry when it is back.
							</>
						)}
					</Banner>
				) : null}

				{staleBanner ? (
					<Banner tone="warning" onDismiss={() => setStaleBanner(null)}>
						{staleBanner}
					</Banner>
				) : null}

				{isEditable ? (
					<>
						<TermsInputs hours={hours} deadline={deadlineInput} onHours={markDirty(setHours)} onDeadline={markDirty(setDeadlineInput)} />

						<div>
							<div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
								<span className="text-[11px] font-semibold text-[#57534E]">
									Who does it? <span className="font-normal text-[#78716C]">· workload left before the deadline if they take it</span>
								</span>
								<button
									type="button"
									onClick={askAi}
									disabled={busy !== null}
									className="inline-flex items-center gap-1 rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#4338CA] hover:bg-[#E0E7FF] disabled:opacity-50"
								>
									{busy === "suggest" ? <Spinner /> : <SparkleIcon className="h-3 w-3" />}
									Suggest
								</button>
							</div>
							<div role="radiogroup" aria-label="Who does it" className="divide-y divide-[#F0EEE9] rounded-lg border border-[#E5E2DC]">
								{eligibleMembers.map(member => {
									const b = breakdownByMember.get(member.id);
									const blocked = leversFor(member.id)?.isBlocked;
									const w = b ? workloadText(b) : null;
									return (
										<label
											key={member.id}
											className={`flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-2 text-xs ${member.id === assigneeId ? "bg-[#F7F6F2]" : "hover:bg-[#FAF9F6]"}`}
										>
											<input type="radio" name={`assignee-${task.id}`} checked={member.id === assigneeId} onChange={() => pickMember(member.id)} className="accent-[#111827]" />
											<span className="min-w-0 flex-1">
												<b className="text-[#111827]">{member.name}</b> <span className="text-[#78716C]">· {ROLE[member.role]}</span>
											</span>
											<span className={`font-mono text-[11px] ${w ? TONE_TEXT[w.tone] : "text-[#78716C]"}`}>
												{w ? w.text : "…"}
												{blocked ? <b className="text-[#BE123C]"> · declined before</b> : null}
											</span>
										</label>
									);
								})}
							</div>
							{suggestion ? (
								<p className="mt-2 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-2 text-xs text-[#312E81]">
									<b>
										AI suggests {firstName(members, suggestion.suggestedAssigneeId)} by {formatDay(suggestion.suggestedDeadline)}
										{suggestion.usedFallbackAi ? " (rule-based)" : ""}:
									</b>{" "}
									{suggestion.aiReasoning}
									{suggestion.warning ? <span className="block font-semibold text-[#B45309]">{suggestion.warning}</span> : null}
								</p>
							) : null}
						</div>

						{unlockLevers?.isBlocked ? (
							<div role="alert" className="space-y-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs">
								{(() => {
									const r = unlockLevers.blockingRecords[0];
									const by = r.rejectedBy === currentUserId ? "You" : firstName(members, r.rejectedBy);
									const whose = r.rejectedBy === r.rejectedAssigneeId ? "" : ` ${firstName(members, r.rejectedAssigneeId)}'s`;
									return (
										<p className="font-semibold text-[#881337]">
											{by} declined{whose} {hoursText(r.estimatedHours)} due {formatDay(r.rejectedDeadline)}: “{r.reason}”. To send {firstName(members, r.rejectedAssigneeId)} the same or tighter terms
											again, explain what changed.
										</p>
									);
								})()}
								<div className="flex flex-wrap items-center gap-1.5">
									<span className="text-[#57534E]">Quick fix:</span>
									{unlockLevers.suggestedNextDeadlineIso ? (
										<button
											type="button"
											onClick={() => markDirty(setDeadlineInput)(toDateInput(unlockLevers.suggestedNextDeadlineIso))}
											className="rounded-full border border-[#111827] bg-white px-2.5 py-0.5 text-[11px] font-semibold hover:bg-[#111827] hover:text-white"
										>
											Due {formatDay(unlockLevers.suggestedNextDeadlineIso)} instead
										</button>
									) : null}
									{unlockLevers.suggestedFitHours ? (
										<button
											type="button"
											onClick={() => markDirty(setHours)(String(unlockLevers.suggestedFitHours))}
											className="rounded-full border border-[#111827] bg-white px-2.5 py-0.5 text-[11px] font-semibold hover:bg-[#111827] hover:text-white"
										>
											Cut to {hoursText(unlockLevers.suggestedFitHours)}
										</button>
									) : null}
									{bestFit ? (
										<button
											type="button"
											onClick={() => pickMember(bestFit.member.id)}
											className="rounded-full border border-[#111827] bg-white px-2.5 py-0.5 text-[11px] font-semibold hover:bg-[#111827] hover:text-white"
										>
											Give to {bestFit.member.name.split(" ")[0]}
										</button>
									) : null}
								</div>
								<label className="block text-[11px] font-semibold text-[#881337]">
									Reason for resending ({firstName(members, unlockLevers.blockingRecords[0].rejectedAssigneeId)} will see it)
									<input
										className={`${inputClass} mt-1 text-xs font-normal`}
										value={overrideReason}
										onChange={e => setOverrideReason(e.target.value)}
										placeholder={`What changed since ${firstName(members, unlockLevers.blockingRecords[0].rejectedBy)} declined?`}
									/>
								</label>
							</div>
						) : null}

						{workloadData?.affectedDependents.map(dep => (
							<p key={dep.taskId} className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#78350F]">
								<b>{dep.title}</b> ({firstName(members, dep.assigneeId)}, due {formatDue(dep.currentDeadline)}) depends on this task — this deadline leaves it no time.{" "}
								{onSelectTask ? (
									<button type="button" onClick={() => onSelectTask(dep.taskId)} className="font-semibold underline" aria-label={`Open ${dep.title}`}>
										Open
									</button>
								) : null}
							</p>
						))}
					</>
				) : null}

				{counterOpen ? (
					<div className="space-y-3 rounded-lg border border-[#D1CCC2] bg-[#F7F6F2] p-3.5">
						<p className="text-xs font-bold text-[#111827]">Your terms</p>
						<TermsInputs hours={counterHours} deadline={counterDeadlineInput} onHours={setCounterHours} onDeadline={setCounterDeadlineInput} />
						<label className="block text-[11px] font-semibold text-[#57534E]">
							Note to {firstName(members, proposal.proposedBy)}
							<textarea className={`${inputClass} mt-1 text-xs font-normal`} rows={2} value={counterNote} onChange={e => setCounterNote(e.target.value)} />
						</label>
					</div>
				) : null}

				{panel === "decline" ? (
					<div className="space-y-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3.5">
						<label htmlFor={`decline-${task.id}`} className="block text-xs font-bold text-[#881337]">
							{meIsAssignee ? "Why are you declining?" : `Why are you declining ${firstName(members, proposal.proposedBy)}'s changes?`}{" "}
							<span className="font-normal text-[#57534E]">
								{meIsAssignee
									? `${firstName(members, proposal.proposedBy)} sees this. If ${firstName(members, proposal.proposedBy)} sends you the same or tighter terms again, ${firstName(members, proposal.proposedBy)} may have to explain what changed.`
									: `${firstName(members, proposal.proposedBy)} sees this. The task comes back to you to revise.`}
							</span>
						</label>
						{meIsAssignee ? (
							<div className="flex flex-wrap gap-1.5">
								{DECLINE_CHIPS.map(chip => (
									<button
										key={chip}
										type="button"
										onClick={() => setDeclineReason(chip)}
										className="rounded-full border border-[#FECDD3] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#881337] hover:border-[#BE123C]"
									>
										{chip}
									</button>
								))}
							</div>
						) : null}
						<textarea id={`decline-${task.id}`} className={`${inputClass} text-xs`} rows={2} value={declineReason} onChange={e => setDeclineReason(e.target.value)} />
					</div>
				) : null}

				<MiniCalendarStrip
					members={members}
					assigneeId={activeAssigneeId}
					deadline={booked ? termsProposal.deadline : activeDeadline}
					estimatedHours={booked ? termsProposal.estimatedHours : activeHours}
					calendarEvents={db.calendarEvents}
					reservedEvents={getReservedEvents(db.tasks, activeAssigneeId, task.id)}
					frozenBlocks={booked ? liveBlocks(db, task) : isEditable || counterOpen ? undefined : proposal.proposedBlocks}
					excludeTaskId={task.id}
					mode={booked ? "booked" : task.status === "sync_failed" ? "unbooked" : "proposed"}
					title={booked ? `On ${stripTitle(assigneeLabel).replace("week", "calendar")}` : `Where it lands · ${stripTitle(assigneeLabel)}`}
					note={note}
					onPlaced={setLivePlaced}
				/>

				{error ? (
					<Banner tone="error">
						{error}
						{blockingDependentIds.length > 0 && onSelectTask ? (
							<span className="mt-1.5 flex flex-wrap gap-1.5">
								{blockingDependentIds.map(id => (
									<button key={id} type="button" onClick={() => onSelectTask(id)} className="rounded border border-[#BE123C] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#BE123C]">
										Open {db.tasks.find(t => t.id === id)?.title ?? id}
									</button>
								))}
							</span>
						) : null}
					</Banner>
				) : null}

				{isEditable ? (
					<div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DC] pt-3">
						{confirmDelete ? (
							<span className="flex items-center gap-2 text-xs">
								<span className="font-semibold text-[#881337]">Delete this {task.status === "draft" ? "draft" : "task"}?</span>
								<button type="button" className={buttonClass.danger} onClick={() => void deleteTask()} disabled={busy !== null}>
									{busy === "delete" ? <Spinner /> : null} Delete
								</button>
								<button type="button" className={buttonClass.secondary} onClick={() => setConfirmDelete(false)}>
									Cancel
								</button>
							</span>
						) : (
							<button type="button" onClick={() => setConfirmDelete(true)} disabled={busy !== null} className="text-xs font-semibold text-[#BE123C] hover:underline disabled:opacity-40">
								{task.status === "draft" ? "Delete draft" : "Delete task"}
							</button>
						)}
						<div className="flex gap-2">
							{task.status === "draft" && dirty ? (
								<button type="button" className={buttonClass.secondary} onClick={() => void saveDraft()} disabled={busy !== null}>
									{busy === "save" ? <Spinner /> : null} Save
								</button>
							) : null}
							<button
								type="button"
								className={buttonClass.primary}
								onClick={() => void submitProposal()}
								disabled={busy !== null || !assigneeId || !hoursValid || !activeDeadline || sendBlocked || zeroFit}
							>
								{busy === "propose" ? <Spinner /> : null}
								{assigneeId ? `Send to ${firstName(members, assigneeId)}` : "Choose who first"}
							</button>
						</div>
					</div>
				) : null}

				{canRespond ? (
					<div className="flex flex-col-reverse gap-2 border-t border-[#E5E2DC] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
						{panel ? (
							<>
								<button
									type="button"
									className={buttonClass.secondary}
									onClick={() => {
										setPanel(null);
										setSlotTaken(false);
									}}
								>
									Cancel
								</button>
								{panel === "counter" ? (
									<button type="button" className={buttonClass.primary} disabled={busy !== null || !counterDeadlineInput || !(Number(counterHours) > 0)} onClick={() => void respond("counter")}>
										{busy === "counter" ? <Spinner /> : null} Send to {firstName(members, proposal.proposedBy)}
									</button>
								) : (
									<button
										type="button"
										className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#BE123C] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
										disabled={busy !== null || !declineReason.trim()}
										onClick={() => void respond("decline")}
									>
										{busy === "decline" ? <Spinner /> : null} Decline
									</button>
								)}
							</>
						) : (
							<>
								<div className="grid grid-cols-2 gap-2 sm:flex">
									<button type="button" className={buttonClass.danger} onClick={() => setPanel("decline")} disabled={busy !== null}>
										Decline
									</button>
									<button type="button" className={buttonClass.secondary} onClick={() => setPanel("counter")} disabled={busy !== null}>
										Ask for changes
									</button>
								</div>
								<div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
									{partialFit ? (
										<span className="text-xs font-semibold text-[#B45309]">
											{hoursText(proposal.estimatedHours - frozenPlaced)} will stay unbooked<span className="hidden sm:inline"> →</span>
										</span>
									) : null}
									<button type="button" className={buttonClass.emerald} onClick={() => void respond("accept")} disabled={busy !== null}>
										{busy === "accept" ? <Spinner /> : <CheckIcon className="h-3.5 w-3.5" />}
										{partialFit ? `Agree to ${hoursText(proposal.estimatedHours)} & book ${hoursText(frozenPlaced)}` : "Accept & book"}
									</button>
								</div>
							</>
						)}
					</div>
				) : null}

				{task.status === "sync_failed" && !booked && (isAssigner || meIsAssignee) ? (
					<div className="flex justify-end border-t border-[#E5E2DC] pt-3">
						<button type="button" className={buttonClass.primary} onClick={() => void retrySync()} disabled={busy !== null}>
							{busy === "retry" ? <Spinner /> : <RefreshIcon className="h-3.5 w-3.5" />}
							Retry calendar
						</button>
					</div>
				) : null}
			</div>
		</article>
	);
}
