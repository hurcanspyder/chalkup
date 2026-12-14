import React from "react";
import { getActiveUser, listStudentRequests } from "@/lib/db";
import { StudentJobBoard } from "@/components/StudentJobBoard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getActiveUser();
  const requests = await listStudentRequests({}, user?.id);

  return <StudentJobBoard initialRequests={requests} />;
}
