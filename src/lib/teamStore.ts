import { createHash, randomBytes } from "node:crypto";
import postgres from "postgres";
import type { AppDatabase, Role, TeamMember } from "./types";

export function teamMode() {
	return process.env.NODE_ENV === "production" || process.env.APP_MODE === "team";
}

const emptyTeam: AppDatabase = {
	members: [],
	meetings: [],
	tasks: [],
	calendarEvents: [],
	rejections: [],
	auditLog: [],
	settings: { simulateCalendarFailure: false }
};

let pool: postgres.Sql | undefined;
let ready: Promise<void> | undefined;

async function initialize(sql: postgres.Sql) {
	await sql.begin(async tx => {
		await tx`select pg_advisory_xact_lock(75983412)`;
		await tx`create table if not exists workspace (singleton boolean primary key check (singleton), data jsonb not null)`;
		await tx`insert into workspace values (true, ${JSON.stringify(emptyTeam)}::text::jsonb) on conflict do nothing`;
		await tx`create table if not exists sessions (digest text primary key, member_id text not null, expires_at timestamptz not null)`;
	});
}

async function database() {
	if (!process.env.PGHOST || !process.env.PGDATABASE) throw new Error("Team database is not configured.");
	const sql = (pool ??= postgres({ max: 5, idle_timeout: 20, onnotice: () => {} }));
	ready ??= initialize(sql).catch(error => {
		ready = undefined;
		throw error;
	});
	await ready;
	return sql;
}

export async function readTeam() {
	const sql = await database();
	const [row] = await sql<{ data: AppDatabase }[]>`select data from workspace`;
	return row.data;
}

export async function updateTeam(updater: (db: AppDatabase, tx: postgres.TransactionSql) => AppDatabase | void | Promise<AppDatabase | void>): Promise<AppDatabase> {
	const sql = await database();
	return sql.begin(async tx => {
		const [row] = await tx<{ data: AppDatabase }[]>`select data from workspace for update`;
		const data = (await updater(row.data, tx)) ?? row.data;
		await tx`update workspace set data=${JSON.stringify(data)}::text::jsonb`;
		return data;
	});
}

export type GitHubAccount = { id: number; login: string };

export function isAdmin(id: string) {
	return id === "github-" + process.env.GITHUB_ADMIN_ID;
}

function addMember(db: AppDatabase, account: GitHubAccount, role: Role): TeamMember {
	const id = "github-" + account.id;
	const profile = { name: "@" + account.login, githubLogin: account.login, role };
	const existing = db.members.find(m => m.id === id);
	if (existing) {
		Object.assign(existing, profile);
		delete existing.removed;
		return existing;
	}
	const member = { id, ...profile, weeklyHours: 40, workdayStartHour: 9, workdayEndHour: 18 };
	db.members.push(member);
	return member;
}

export async function grantAccess(account: GitHubAccount, role: Role) {
	await updateTeam(db => {
		addMember(db, account, role);
	});
}

export async function revokeAccess(id: string) {
	if (isAdmin(id)) throw new Error("Cannot remove the admin.");
	await updateTeam(async (db, tx) => {
		const member = db.members.find(m => m.id === id);
		if (member) member.removed = true;
		await tx`delete from sessions where member_id=${id}`;
	});
}

function digest(token: string) {
	return createHash("sha256").update(token).digest("hex");
}

export const SESSION_SECONDS = 7 * 24 * 60 * 60;

export async function createSession(account: GitHubAccount) {
	const id = "github-" + account.id;
	const token = randomBytes(32).toString("base64url");
	let allowed = false;
	await updateTeam(async (db, tx) => {
		const member = db.members.find(m => m.id === id);
		if (!isAdmin(id) && (!member || member.removed)) return;
		addMember(db, account, member?.role ?? "pm");
		await tx`delete from sessions where expires_at <= now()`;
		await tx`insert into sessions values (${digest(token)},${id}, now() + ${SESSION_SECONDS} * interval '1 second')`;
		allowed = true;
	});
	return allowed ? token : null;
}

export async function sessionMember(token: string) {
	const sql = await database();
	const [session] = await sql<{ member_id: string }[]>`select member_id from sessions where digest=${digest(token)} and expires_at>now()`;
	return session?.member_id;
}

export async function endSession(token: string) {
	const sql = await database();
	await sql`delete from sessions where digest=${digest(token)}`;
}
