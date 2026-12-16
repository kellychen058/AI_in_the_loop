"use client";

import { usePersona } from "@/context/PersonaContext";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { LockClosedIcon, XIcon } from "./Icons";
import { apiFetch, buttonClass, errorText, inputClass } from "./ui";

export function SignIn() {
	const error = useSearchParams().get("auth");
	return (
		<main className="grid min-h-screen place-items-center p-5">
			<section className="w-full max-w-sm rounded-2xl border border-[#D1CCC2] bg-white p-8 shadow-sm">
				<div className="flex items-center gap-2 text-sm font-bold">
					<span className="grid h-8 w-8 place-items-center rounded-lg bg-[#111827] text-xs text-white">LH</span> Living Handshake
				</div>
				<h1 className="mt-8 text-2xl font-bold tracking-tight">Sign in to your team</h1>
				<p className="mt-2 text-sm leading-6 text-[#57534E]">Review proposals, agree on deadlines and plan your week together.</p>
				{error && (
					<p role="alert" className="mt-4 text-sm text-[#BE123C]">
						{error === "denied" ? "This account isn’t on the team. Ask the admin to add your GitHub username." : "Sign-in failed. Please try again."}
					</p>
				)}
				<a className={buttonClass.primary + " mt-6 w-full py-3 text-sm"} href="/api/auth/github">
					Continue with GitHub
				</a>
				<p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#78716C]">
					<LockClosedIcon className="h-3.5 w-3.5" />
					Private team · Invite only
				</p>
			</section>
		</main>
	);
}

export function TeamAccess() {
	const { members, session, currentUser, refreshDb } = usePersona();
	const dialog = useRef<HTMLDialogElement>(null);
	const [login, setLogin] = useState("");
	const [role, setRole] = useState("engineer");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	async function change(remove?: string) {
		setBusy(true);
		setError("");
		try {
			const result = await apiFetch("/api/team", { method: "POST", body: remove ? { remove } : { login, role } });
			if (!result.ok) return setError(errorText(result));
			if (!remove) setLogin("");
			await refreshDb({ broadcast: true });
		} catch {
			setError("Could not update the team. Try again.");
		} finally {
			setBusy(false);
		}
	}
	return (
		<div className="flex items-center gap-2">
			<span className="max-w-40 truncate text-xs font-semibold">{currentUser?.name}</span>
			<button className={buttonClass.secondary} onClick={() => dialog.current?.showModal()}>
				Team
			</button>
			<form action="/api/auth/logout" method="post">
				<button className={buttonClass.secondary}>Sign out</button>
			</form>
			<dialog ref={dialog} aria-labelledby="team-title" className="w-[min(92vw,26rem)] rounded-2xl bg-white p-6 text-[#111827] shadow-xl backdrop:bg-[#111827]/35">
				<div className="flex items-center justify-between">
					<h2 id="team-title" className="text-lg font-bold">
						Team members
					</h2>
					<button aria-label="Close" onClick={() => dialog.current?.close()}>
						<XIcon className="h-5 w-5" />
					</button>
				</div>
				{session?.admin && (
					<form
						className="mt-4 space-y-3"
						onSubmit={event => {
							event.preventDefault();
							void change();
						}}
					>
						<p className="text-xs leading-5 text-[#57534E]">Adding a GitHub account gives it access to all meeting notes, tasks and calendars. Share the workspace link with your teammate.</p>
						<input required aria-label="GitHub username" placeholder="GitHub username" className={inputClass} value={login} onChange={event => setLogin(event.target.value)} />
						<div className="flex gap-2">
							<select aria-label="Role" className={inputClass} value={role} onChange={event => setRole(event.target.value)}>
								<option value="engineer">Engineer</option>
								<option value="designer">Designer</option>
								<option value="pm">PM</option>
							</select>
							<button className={buttonClass.primary + " shrink-0"} disabled={busy || !login.trim()}>
								Add member
							</button>
						</div>
					</form>
				)}
				{error && (
					<p role="alert" className="mt-3 text-sm text-[#BE123C]">
						{error}
					</p>
				)}
				<ul className="mt-5 divide-y border-t">
					{members
						.filter(m => !m.removed)
						.map(m => (
							<li key={m.id} className="flex items-center justify-between gap-3 py-3">
								<div className="min-w-0">
									<p className="truncate text-sm font-semibold">{m.name}</p>
									<p className="text-xs capitalize text-[#78716C]">{m.role === "pm" ? "PM" : m.role}</p>
								</div>
								{session?.admin && m.id !== session.id && (
									<button
										className={buttonClass.danger}
										disabled={busy}
										onClick={() => {
											if (window.confirm("Remove " + m.name + " and sign them out? Existing assignments will remain.")) void change(m.id);
										}}
									>
										Remove
									</button>
								)}
							</li>
						))}
				</ul>
			</dialog>
		</div>
	);
}
