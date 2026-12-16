import { resetDb } from "@/lib/store";
import { teamMode } from "@/lib/teamStore";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
	if (teamMode()) return new Response(null, { status: 404 });
	try {
		const db = await resetDb();
		return NextResponse.json(
			{ ok: true, db },
			{
				headers: {
					"Cache-Control": "no-store"
				}
			}
		);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Failed to reset demo data.";
		return NextResponse.json({ ok: false, error: message }, { status: 500 });
	}
}
