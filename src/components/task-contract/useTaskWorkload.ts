"use client";

import type { AffectedDependentTask, AppDatabase, WorkloadBreakdown } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../ui";

interface WorkloadResponse {
	breakdowns: WorkloadBreakdown[];
	affectedDependents: AffectedDependentTask[];
}

/** Refresh capacity when the task inputs or polled calendar state changes. */
export function useTaskWorkload({
	deadline,
	estimatedHours,
	taskId,
	tasks,
	calendarEvents
}: {
	deadline: string;
	estimatedHours: number;
	taskId: string;
	tasks: AppDatabase["tasks"];
	calendarEvents: AppDatabase["calendarEvents"];
}) {
	const hoursValid = Number.isFinite(estimatedHours) && estimatedHours > 0;
	const workloadQuery = useMemo(() => {
		if (!deadline || !hoursValid) return null;
		return {
			deadline,
			estimatedHours,
			excludeTaskId: taskId,
			taskId
		};
	}, [deadline, estimatedHours, hoursValid, taskId]);
	const [workloadResult, setWorkloadResult] = useState<{
		query: NonNullable<typeof workloadQuery>;
		data: WorkloadResponse;
	} | null>(null);
	const workloadData = workloadResult?.query === workloadQuery ? workloadResult.data : null;

	useEffect(() => {
		if (!workloadQuery) return;
		const controller = new AbortController();
		const timer = window.setTimeout(async () => {
			try {
				const res = await apiFetch<WorkloadResponse>("/api/workload", {
					method: "POST",
					body: workloadQuery,
					signal: controller.signal
				});
				if (!controller.signal.aborted) {
					setWorkloadResult(res.ok ? { query: workloadQuery, data: res.data } : null);
				}
			} catch {
				if (!controller.signal.aborted) setWorkloadResult(null);
			}
		}, 180);
		return () => {
			controller.abort();
			window.clearTimeout(timer);
		};
	}, [workloadQuery, tasks, calendarEvents]);

	return workloadData;
}
