import React from "react";
import { listTutors } from "@/lib/db";
import { TutorDirectory } from "@/components/TutorDirectory";

export const dynamic = "force-dynamic";

export default async function TutorsPage() {
  const tutors = await listTutors();
  return <TutorDirectory initialTutors={tutors} />;
}
