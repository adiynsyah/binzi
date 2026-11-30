// /cms/pengguna/[id] (card S5-06 §10, screens 25b–25d): one account's
// progress, grades, account box, and admin history, plus the admin
// actions its capabilities allow. ADMIN+ here (matrix: /cms/pengguna
// prefix) and inside every service. An id outside USER_ID_PATTERN, an
// unknown id, or a soft-deleted account → notFound(). No loading.tsx
// (decision 15: notFound() under it would answer 200).
import { notFound } from "next/navigation";

import { UserDetail } from "@/components/cms/user-detail";
import { NotFoundError } from "@/lib/errors";
import { requireRole } from "@/lib/rbac";
import { getLearnerRecordForStaff } from "@/modules/attempt/service";
import { listPendingReportsForUser } from "@/modules/recovery/service";
import { USER_ID_PATTERN } from "@/modules/user/schema";
import { getUserForCms, type UserDetailDTO } from "@/modules/user/service";

export default async function CmsPenggunaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sessionUser = await requireRole("ADMIN");
  const { id } = await params;
  if (!USER_ID_PATTERN.test(id)) notFound();

  let user: UserDetailDTO;
  try {
    user = await getUserForCms(sessionUser, { userId: id });
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
  const [record, reports] = await Promise.all([
    getLearnerRecordForStaff(sessionUser, { userId: user.id }),
    listPendingReportsForUser(sessionUser, { userId: user.id }),
  ]);
  return <UserDetail user={user} record={record} reports={reports} viewerRole={sessionUser.role} />;
}
