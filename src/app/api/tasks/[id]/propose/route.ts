import { authorize } from "@/lib/auth";
import type { CheckInDaysBefore } from "@/lib/types";
import { proposeTask, readJsonBody, runWorkflowRoute } from "@/lib/workflow";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const session = await authorize(request);
	if (session instanceof Response) return session;
	const { id } = await params;
	return runWorkflowRoute(async () => {
		const body = await readJsonBody(request);
		return proposeTask({
			taskId: id,
			actorId: session.id ?? (body.actorId as string),
			expectedUpdatedAt: typeof body.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : undefined,
			assigneeId: body.assigneeId as string,
			deadline: body.deadline as string,
			estimatedHours: body.estimatedHours as number,
			note: body.note as string | undefined,
			overrideRejectedReason: body.overrideRejectedReason as string | undefined,
			title: body.title as string | undefined,
			description: body.description as string | undefined,
			dependsOnTaskIds: body.dependsOnTaskIds as string[] | undefined,
			checkInDaysBefore: body.checkInDaysBefore as CheckInDaysBefore | null | undefined
		});
	});
}
