import { authorize, githubAccount } from "@/lib/auth";
import { grantAccess, revokeAccess } from "@/lib/teamStore";

export async function POST(request: Request) {
	const session = await authorize(request);
	if (session instanceof Response) return session;
	if (!session.admin) return Response.json({ error: "Admin access required." }, { status: 403 });
	const body = await request.json().catch(() => null);
	if (body?.remove) {
		if (typeof body.remove !== "string" || body.remove === session.id) return Response.json({ error: "Cannot remove that member." }, { status: 400 });
		await revokeAccess(body.remove);
	} else {
		const login = typeof body?.login === "string" ? body.login.trim().replace(/^@/, "") : "";
		if (!/^[a-z0-9-]{1,39}$/i.test(login) || !["pm", "designer", "engineer"].includes(body?.role)) return Response.json({ error: "Enter a GitHub username and role." }, { status: 400 });
		const account = await githubAccount(login).catch(() => undefined);
		if (account === undefined) return Response.json({ error: "GitHub lookup failed. Try again later." }, { status: 502 });
		if (!account || account.login.toLowerCase() !== login.toLowerCase()) return Response.json({ error: "GitHub user not found." }, { status: 404 });
		await grantAccess(account, body.role);
	}
	return Response.json({ ok: true });
}
