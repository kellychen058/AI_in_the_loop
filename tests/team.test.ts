import { GET as callback } from "@/app/api/auth/callback/route";
import { GET as begin } from "@/app/api/auth/github/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { PATCH as outage } from "@/app/api/calendar/route";
import { POST as reset } from "@/app/api/demo/reset/route";
import { GET as state } from "@/app/api/state/route";
import { POST as propose } from "@/app/api/tasks/[id]/propose/route";
import { POST as respond } from "@/app/api/tasks/[id]/respond/route";
import { POST as draft } from "@/app/api/tasks/route";
import { POST as membership } from "@/app/api/team/route";
import { FLOW_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const app = "https://planner.example.org";
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => ({ value: jar.get(name) }) }) }));

beforeEach(() => {
	vi.stubEnv("APP_MODE", "team");
	vi.stubEnv("APP_ORIGIN", app);
	vi.stubEnv("GITHUB_ADMIN_ID", "101");
	vi.stubEnv("GITHUB_CLIENT_ID", "client");
	vi.stubEnv("GITHUB_CLIENT_SECRET", randomUUID());
});
afterEach(() => {
	jar.clear();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

function post(body: unknown, origin = app) {
	return new NextRequest(app, { method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

it("blocks anonymous reads, cross-origin writes and demo controls in team mode", async () => {
	expect((await state(new Request(app))).status).toBe(401);
	expect((await draft(post({ actorId: "alice" }, "https://other.example.org"))).status).toBe(403);
	expect((await reset()).status).toBe(404);
	expect((await outage(post({ simulateCalendarFailure: true }))).status).toBe(404);
});

async function flow() {
	const start = (await begin()) as NextResponse;
	const params = new URL(start.headers.get("location")!).searchParams;
	const cookie = start.cookies.get(FLOW_COOKIE)!;
	const finish = (state = params.get("state")) =>
		callback(new NextRequest(app + "/api/auth/callback?code=example&state=" + state, { headers: { cookie: cookie.name + "=" + cookie.value } })) as Promise<NextResponse>;
	return { finish, params };
}

it("binds the callback to the browser and the PKCE challenge", async () => {
	const { finish, params } = await flow();
	const exchange = vi.fn<(url: string, init: RequestInit) => Promise<Response>>().mockResolvedValue(Response.json({ error: "invalid_grant" }));
	vi.stubGlobal("fetch", exchange);
	expect((await finish("wrong")).headers.get("location")).toBe(app + "/?auth=failed");
	expect(exchange).not.toHaveBeenCalled();
	await finish();
	const verifier = (exchange.mock.calls[0][1].body as URLSearchParams).get("code_verifier")!;
	expect(createHash("sha256").update(verifier).digest("base64url")).toBe(params.get("code_challenge"));
});

it.runIf(process.env.RUN_TEAM_DB_TESTS === "1")("enforces GitHub membership, task identity and session revocation across concurrent requests", async () => {
	const admin = postgres({ max: 1 });
	const name = "handshake_test_" + randomUUID().replaceAll("-", "");
	await admin`create database ${admin(name)}`;
	vi.stubEnv("PGDATABASE", name);
	try {
		let account = { login: "owner", type: "User", id: 101 };
		vi.stubGlobal("fetch", async (url: string) => Response.json(url.endsWith("/access_token") ? { access_token: "test" } : account));
		async function login() {
			const { finish } = await flow();
			return (await finish()).cookies.get(SESSION_COOKIE)?.value;
		}
		const owner = (await login())!;
		jar.set(SESSION_COOKIE, owner);
		expect(await (await state(new Request(app))).json()).toMatchObject({ tasks: [] });
		account = { login: "teammate", type: "User", id: 202 };
		expect(await login()).toBeUndefined();
		expect((await membership(post({ login: "teammate", role: "designer" }))).status).toBe(200);
		account.id = 303;
		expect(await login()).toBeUndefined();
		account.id = 202;
		account.login = "renamed";
		const member = (await login())!;
		jar.set(SESSION_COOKIE, member);
		expect((await membership(post({ remove: "github-101" }))).status).toBe(403);
		const created = await Promise.all(["UI", "UX"].map(title => draft(post({ title, estimatedHours: 1, actorId: "github-101" }))));
		const { tasks } = await (await state(new Request(app))).json();
		expect(tasks).toHaveLength(2);
		const { task } = await created[0].json();
		expect(task.currentProposal.proposedBy).toBe("github-202");
		const ctx = { params: Promise.resolve({ id: task.id }) };
		const deadline = new Date(Date.now() + 14 * 86400000).toISOString();
		const proposed = await propose(post({ assigneeId: "github-101", estimatedHours: 1, deadline }), ctx);
		expect(proposed.status).toBe(200);
		const accept = () => respond(post({ action: "accept", actorId: "github-101", expectedVersion: 1 }), ctx);
		expect((await accept()).status).toBe(403);
		jar.set(SESSION_COOKIE, owner);
		expect((await (await accept()).json()).task.status).toBe("confirmed");
		await membership(post({ remove: "github-202" }));
		jar.set(SESSION_COOKIE, member);
		expect((await state(new Request(app))).status).toBe(401);
		expect(await login()).toBeUndefined();
		jar.set(SESSION_COOKIE, owner);
		const signOut = post({});
		signOut.cookies.set(SESSION_COOKIE, owner);
		await logout(signOut);
		expect((await state(new Request(app))).status).toBe(401);
	} finally {
		await admin`drop database ${admin(name)} with (force)`;
		await admin.end();
	}
});
