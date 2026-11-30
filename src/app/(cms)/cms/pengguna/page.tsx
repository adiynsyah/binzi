// /cms/pengguna (card S5-06 §9, screens 25a/25t): search, filter, and page
// through every account. ADMIN+ here (matrix: /cms/pengguna prefix) and
// inside the service. The URL is the contract — unknown values fall back
// to defaults, never 400/500. No loading.tsx (decision 15).
import { UserList } from "@/components/cms/user-list";
import { requireRole } from "@/lib/rbac";
import { listUsersQuery } from "@/modules/user/schema";
import { listUsersForCms } from "@/modules/user/service";

export default async function CmsPenggunaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sessionUser = await requireRole("ADMIN");
  const params = await searchParams;
  const data = await listUsersForCms(sessionUser, params);
  const { q, saring, urut } = listUsersQuery.parse(params);
  return <UserList data={data} state={{ q, saring, urut }} />;
}
