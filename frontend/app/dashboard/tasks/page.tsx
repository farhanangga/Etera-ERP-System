import type { Metadata } from "next";
import TasksView from "@/components/tasks/TasksView";
import type { TasksData } from "@/components/tasks/types";
import { fetchDashboard } from "@/lib/api";

export const metadata: Metadata = { title: "Tasks – ETERA", description: "Tasks and progress for your team." };

/* Data dari backend: GET /api/dashboard/tasks (sumber: src/data/dashboard/tasks.ts). */
export default async function TasksPage() {
  const data = await fetchDashboard<TasksData>("tasks");
  return <TasksView data={data} />;
}
