"use client";

import { usePersona } from "@/context/PersonaContext";
import { countDeskActionItems } from "@/lib/deskQueue";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertIcon, FlaskIcon, RefreshIcon } from "./Icons";
import { TeamAccess } from "./TeamAccess";

const NAV_ITEMS = [
	{ href: "/", label: "Desk", match: (p: string) => p === "/" || p.startsWith("/inbox") },
	{ href: "/calendar", label: "Week", match: (p: string) => p.startsWith("/calendar") },
	{ href: "/decisions", label: "Ledger", match: (p: string) => p.startsWith("/decisions") }
] as const;

function CountPill({ count }: { count: number }) {
	return count > 0 ? <span className="rounded-full bg-[#BE123C] px-1.5 font-mono text-[10px] font-bold leading-4 text-white tabular-nums">{count}</span> : null;
}

export function AppHeader() {
	const pathname = usePathname();
	const { db, session, currentUser, members, activeMemberId, setActiveMemberId, refreshDb, resetDemo, toggleSimulateFailure, isResetting, isTogglingOutage } = usePersona();
	const [labOpen, setLabOpen] = useState(false);
	const [confirmReset, setConfirmReset] = useState(false);
	const labRef = useRef<HTMLDivElement>(null);
	const outage = db?.settings.simulateCalendarFailure ?? false;

	const counts = useMemo(() => new Map((db?.members ?? []).map(m => [m.id, countDeskActionItems(db!.tasks, m, db!.calendarEvents)])), [db]);

	useEffect(() => {
		if (!labOpen) return;
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && setLabOpen(false);
		const onClick = (e: MouseEvent) => labRef.current && !labRef.current.contains(e.target as Node) && setLabOpen(false);
		window.addEventListener("keydown", onKey);
		window.addEventListener("mousedown", onClick);
		return () => {
			window.removeEventListener("keydown", onKey);
			window.removeEventListener("mousedown", onClick);
		};
	}, [labOpen]);

	useEffect(() => {
		if (!labOpen) setConfirmReset(false);
	}, [labOpen]);

	return (
		<div className="sticky top-0 z-30">
			{outage ? (
				<div role="status" className="flex flex-wrap items-center justify-between gap-2 bg-[#BE123C] px-4 py-1.5 text-xs font-semibold text-white sm:px-6">
					<span className="inline-flex items-center gap-1.5">
						<AlertIcon className="h-3.5 w-3.5" />
						Simulated calendar outage is on — agreements save, calendar writes fail.
					</span>
					<button
						type="button"
						onClick={() => void toggleSimulateFailure()}
						disabled={isTogglingOutage}
						className="rounded border border-white/40 bg-white/15 px-2 py-0.5 text-[11px] hover:bg-white/25 disabled:opacity-60"
					>
						Turn off
					</button>
				</div>
			) : null}

			<header className="border-b border-[#E5E2DC] bg-white/95 backdrop-blur">
				<div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
					<div className="flex items-center gap-4">
						<Link href="/" className="flex items-center gap-2" aria-label="Living Handshake home">
							<span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#111827] text-xs font-bold text-white">LH</span>
							<span className="hidden text-sm font-bold tracking-tight text-[#111827] sm:block">Living Handshake</span>
						</Link>
						<nav aria-label="Primary" className="inline-flex items-center rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-0.5">
							{NAV_ITEMS.map(item => {
								const active = item.match(pathname);
								return (
									<Link
										key={item.href}
										href={item.href}
										aria-current={active ? "page" : undefined}
										className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold ${active ? "bg-white text-[#111827] shadow-sm" : "text-[#57534E] hover:text-[#111827]"}`}
									>
										{item.label}
										{item.href === "/" && currentUser ? <CountPill count={counts.get(currentUser.id) ?? 0} /> : null}
									</Link>
								);
							})}
						</nav>
					</div>

					{session ? (
						<TeamAccess />
					) : (
						<div className="flex flex-wrap items-center gap-2">
							<span className="text-[11px] text-[#78716C]">Demo as</span>
							<div role="group" aria-label="Demo persona" className="inline-flex items-center gap-0.5 rounded-full border border-[#E5E2DC] bg-[#F7F6F2] p-0.5">
								{members.map(member => {
									const active = member.id === activeMemberId;
									const count = counts.get(member.id) ?? 0;
									return (
										<button
											key={member.id}
											type="button"
											onClick={() => setActiveMemberId(member.id)}
											aria-pressed={active}
											title={`${member.name}${count > 0 ? ` — ${count} waiting on them` : ""}`}
											className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-[#111827] text-white" : "text-[#57534E] hover:text-[#111827]"}`}
										>
											{member.name.split(" ")[0]}
											{active ? null : <CountPill count={count} />}
										</button>
									);
								})}
							</div>

							<div className="relative" ref={labRef}>
								<button
									type="button"
									aria-expanded={labOpen}
									aria-haspopup="dialog"
									aria-label="Demo Lab"
									onClick={() => setLabOpen(v => !v)}
									className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${outage ? "border-[#BE123C] bg-[#FFF1F2] text-[#BE123C]" : "border-[#D1CCC2] bg-white text-[#111827] hover:bg-[#F7F6F2]"}`}
								>
									<FlaskIcon className="h-3.5 w-3.5" />
									<span className="hidden sm:inline">Demo Lab</span>
								</button>

								{labOpen ? (
									<div role="dialog" aria-label="Demo Lab" className="absolute right-0 mt-2 w-72 space-y-3 rounded-xl border border-[#D1CCC2] bg-white p-3.5 text-xs shadow-xl">
										<div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2">
											<span className="text-[11px] font-bold uppercase tracking-wider text-[#57534E]">Demo Lab</span>
											<button type="button" onClick={() => void refreshDb()} className="inline-flex items-center gap-1 text-[11px] text-[#57534E] hover:text-[#111827]">
												<RefreshIcon className="h-3 w-3" />
												Sync now
											</button>
										</div>
										<div className="flex items-start justify-between gap-3">
											<div>
												<p id="outage-label" className="font-semibold text-[#111827]">
													Calendar outage
												</p>
												<p className="text-[11px] text-[#57534E]">Agreements still save; calendar writes fail until you retry.</p>
											</div>
											<button
												type="button"
												role="switch"
												aria-checked={outage}
												aria-labelledby="outage-label"
												disabled={isTogglingOutage || !db}
												onClick={() => void toggleSimulateFailure()}
												className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50 ${outage ? "bg-[#BE123C]" : "bg-[#D6D3CD]"}`}
											>
												<span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${outage ? "left-[18px]" : "left-0.5"}`} />
											</button>
										</div>
										<div className="border-t border-[#E5E2DC] pt-3">
											<p className="font-semibold text-[#111827]">Reset demo data</p>
											<p className="text-[11px] text-[#57534E]">Fresh workweek for everyone on this server.</p>
											{confirmReset ? (
												<div className="mt-2 flex items-center justify-between rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1.5">
													<span className="text-[11px] font-semibold text-[#881337]">Erase everyone&apos;s changes?</span>
													<span className="flex gap-1.5">
														<button type="button" onClick={() => setConfirmReset(false)} className="rounded-md border border-[#D1CCC2] bg-white px-2 py-0.5 text-[11px] font-semibold">
															Cancel
														</button>
														<button
															type="button"
															disabled={isResetting}
															onClick={async () => {
																await resetDemo();
																setLabOpen(false);
															}}
															className="rounded-md bg-[#BE123C] px-2 py-0.5 text-[11px] font-semibold text-white disabled:opacity-50"
														>
															{isResetting ? "Resetting…" : "Reset"}
														</button>
													</span>
												</div>
											) : (
												<button
													type="button"
													onClick={() => setConfirmReset(true)}
													className="mt-2 w-full rounded-lg border border-[#D1CCC2] bg-[#F7F6F2] px-3 py-1.5 font-semibold text-[#111827] hover:bg-[#ECEAE4]"
												>
													Reset…
												</button>
											)}
										</div>
									</div>
								) : null}
							</div>
						</div>
					)}
				</div>
			</header>
		</div>
	);
}
