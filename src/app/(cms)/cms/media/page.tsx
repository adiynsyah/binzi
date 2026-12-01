// /cms/media (card S1-06 §5; screens 24a, 24t) — replaces the A-15
// placeholder. EDITOR+ here (matrix: /cms/media exact) and inside the
// service. The URL is the contract (?q, ?saring, ?urut, ?tampil, ?aset):
// unknown values fall back to defaults, never 400/500.
import { MediaLibrary } from "@/components/cms/media-library";
import { requireRole } from "@/lib/rbac";
import { listMedia } from "@/modules/media/service";

export default async function CmsMediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sessionUser = await requireRole("EDITOR");
  const data = await listMedia(sessionUser, await searchParams);
  return <MediaLibrary data={data} />;
}
