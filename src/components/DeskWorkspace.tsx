"use client";

import { usePersona } from "@/context/PersonaContext";
import { bookedProposal, groupDeskTasks, type DeskBucket } from "@/lib/deskQueue";
import { canPropose } from "@/lib/taskRoles";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeftIcon, PlusIcon } from "./Icons";
import { MeetingIngestPanel } from "./MeetingIngestPanel";
import { queueLabel } from "./task-contract/status";
import { TaskContract } from "./TaskContract";
import { Banner, buttonClass, hoursText, TONE_TEXT } from "./ui";

const SECTIONS: { key: DeskBucket; label: string }[] = [
	{ key: "action", label: "Your move" },
	{ key: "waiting", label: "Waiting on others" },
	{ key: "scheduled", label: "Booked" }
];

export function DeskWorkspace() {
	const { db, loading, error, currentUser, refreshDb, session } = usePersona();
	const router = useRouter();
	const urlTaskId = useSearchParams().get("task");

	const [selectedTaskId, setSelectedTaskId] = useState<string | null>(urlTaskId);
	const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(urlTaskId));
	const [intakeOpen, setIntakeOpen] = useState(false);
	const [toast, setToast] = useState<{ message: string; tone: "success" | "error" | "warning" } | null>(null);

	const canCreate = canPropose(currentUser);
	const grouped = useMemo(() => groupDeskTasks(db?.tasks ?? [], currentUser, db?.calendarEvents), [db?.tasks, db?.calendarEvents, currentUser]);
	const visible = useMemo(() => [...grouped.action, ...grouped.waiting, ...grouped.scheduled], [grouped]);

	useEffect(() => {
		if (urlTaskId) {
			setSelectedTaskId(urlTaskId);
			setMobileDetailOpen(true);
			setIntakeOpen(false);
		}
	}, [urlTaskId]);

	// A persona switch must not keep showing the previous persona's task.
	const userId = currentUser?.id;
	const [shownUserId, setShownUserId] = useState(userId);
	const [clearUrl, setClearUrl] = useState(false);
	if (userId !== shownUserId) {
		setShownUserId(userId);
		// The first load only resolves who is signed in; keep a ?task= deep link.
		if (shownUserId !== undefined) {
			setSelectedTaskId(null);
			setMobileDetailOpen(false);
			setIntakeOpen(false);
			setClearUrl(true);
		}
	}
	useEffect(() => {
		if (!clearUrl) return;
		setClearUrl(false);
		router.replace("/", { scroll: false });
	}, [clearUrl, router]);

	const selectedTask = useMemo(() => {
		if (!db) return undefined;
		return (selectedTaskId ? db.tasks.find(t => t.id === selectedTaskId) : undefined) ?? visible[0]?.task;
	}, [db, selectedTaskId, visible]);

	function selectTask(taskId: string) {
		setSelectedTaskId(taskId);
		setIntakeOpen(false);
		setMobileDetailOpen(true);
		router.replace(`/?task=${encodeURIComponent(taskId)}`, { scroll: false });
	}

	function openIntake() {
		setIntakeOpen(true);
		setMobileDetailOpen(true);
	}

	async function handleDone(message: string, tone: "success" | "error" = "success") {
		setToast({ message, tone });
		await refreshDb({ broadcast: true });
	}

	return (
		<div className="space-y-3">
			<div aria-live="polite" className="space-y-2">
				{error ? (
					<Banner tone="error" title="Couldn't load the latest data">
						{error}
					</Banner>
				) : null}
				{toast ? (
					<Banner tone={toast.tone} onDismiss={() => setToast(null)}>
						{toast.message}
					</Banner>
				) : null}
			</div>

			<div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
				<aside className={`space-y-3 ${mobileDetailOpen ? "hidden lg:block" : "block"}`}>
					{canCreate ? (
						<button
							type="button"
							onClick={() => (intakeOpen ? setIntakeOpen(false) : openIntake())}
							aria-pressed={intakeOpen}
							className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
								intakeOpen ? "border-[#111827] bg-[#F3F2ED] text-[#111827]" : "border-[#D1CCC2] bg-white text-[#111827] hover:bg-[#F7F6F2]"
							}`}
						>
							<PlusIcon className="h-3.5 w-3.5" />
							New tasks from meeting notes
						</button>
					) : null}

					<nav aria-label="Your tasks" className="overflow-hidden rounded-xl border border-[#E5E2DC] bg-white shadow-sm">
						{loading ? <p className="p-4 text-xs text-[#78716C]">Loading…</p> : null}
						{!loading && visible.length === 0 ? (
							<p className="p-5 text-center text-xs text-[#78716C]">{canCreate ? "Nothing here yet. Start with meeting notes." : "Nothing for you yet. Proposals sent to you show up here."}</p>
						) : null}
						{SECTIONS.filter(section => grouped[section.key].length > 0).map((section, i) => (
							<section key={section.key} className={i > 0 ? "border-t border-[#E5E2DC]" : ""}>
								<h2 className="px-3.5 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
									{section.label} · {grouped[section.key].length}
								</h2>
								<ul className="divide-y divide-[#F0EEE9]">
									{grouped[section.key].map(({ task, meta }) => {
										const selected = !intakeOpen && task.id === selectedTask?.id;
										const status = db && currentUser ? queueLabel(db, task, meta.kind, currentUser.id) : null;
										return (
											<li key={task.id}>
												<button
													type="button"
													onClick={() => selectTask(task.id)}
													aria-current={selected ? "true" : undefined}
													className={`block w-full px-3.5 py-2.5 text-left transition-colors ${selected ? "bg-[#F3F2ED] shadow-[inset_3px_0_0_#111827]" : "hover:bg-[#FAF9F6]"}`}
												>
													<span className="flex items-baseline justify-between gap-2">
														<span className="truncate text-[13px] font-semibold text-[#111827]">{task.title}</span>
														<span className="shrink-0 font-mono text-[11px] text-[#57534E]">
															{hoursText((meta.kind === "booked" ? bookedProposal(task, db?.calendarEvents) : task.currentProposal).estimatedHours)}
														</span>
													</span>
													{status ? <span className={`block truncate text-[11px] ${TONE_TEXT[status.tone]}`}>{status.text}</span> : null}
												</button>
											</li>
										);
									})}
								</ul>
							</section>
						))}
					</nav>
				</aside>

				<section className={mobileDetailOpen ? "block" : "hidden lg:block"}>
					{mobileDetailOpen ? (
						<button type="button" onClick={() => setMobileDetailOpen(false)} className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] lg:hidden">
							<ArrowLeftIcon className="h-3.5 w-3.5" />
							Back
						</button>
					) : null}

					{canCreate && intakeOpen && currentUser ? (
						<MeetingIngestPanel
							demo={!session}
							currentUserId={currentUser.id}
							onChanged={() => refreshDb({ broadcast: true })}
							onCreated={(firstId, notice) => {
								if (notice) setToast(notice);
								if (firstId) selectTask(firstId);
							}}
							onClose={() => setIntakeOpen(false)}
						/>
					) : selectedTask && db && currentUser ? (
						<TaskContract key={selectedTask.id} task={selectedTask} db={db} currentUserId={currentUser.id} onSelectTask={selectTask} onDone={handleDone} />
					) : !loading ? (
						<div className="rounded-xl border border-dashed border-[#D1CCC2] bg-white p-10 text-center">
							<p className="text-sm font-semibold text-[#111827]">Nothing selected</p>
							<p className="mt-1 text-xs text-[#57534E]">{canCreate ? "Paste meeting notes to get draft tasks." : "Proposals sent to you will appear on the left."}</p>
							{canCreate ? (
								<button type="button" onClick={openIntake} className={`${buttonClass.primary} mt-4`}>
									<PlusIcon className="h-3.5 w-3.5" />
									New tasks from meeting notes
								</button>
							) : null}
						</div>
					) : null}
				</section>
			</div>
		</div>
	);
}
