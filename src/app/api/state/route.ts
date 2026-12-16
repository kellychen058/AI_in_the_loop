import { authorize } from "@/lib/auth";
import { readDb } from "@/lib/store";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
	const session = await authorize(request);
	if (session instanceof Response) return session;
	try {
		const db = await readDb();
		return NextResponse.json(db, {
			headers: {
				"Cache-Control": "no-store",
				...(session.id ? { "X-Member-Id": session.id } : {})
			}
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Failed to load application state.";
		return NextResponse.json({ error: message }, { status: 500 });
	}
}
