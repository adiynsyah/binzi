// GET /media/{id} — image delivery (card S1-06 decisions 1 & 14).
//
// Public, no session: an unguessable UUID of an IMAGE row is the whole
// capability (video/documents → 404). Outside /cms and /api, so neither the
// proxy matcher nor the RBAC matrix touches it (minRoleForPath → null).
//
//   r2     → 302 to a fresh presigned GET (1 h, response type from the DB),
//            Cache-Control: public, max-age=300. The bucket stays private.
//   memory → 200 with the bytes (e2e only; refused on Vercel by env).
//   miss   → 404 no-store · storage unset → 503 no-store · else 500 no-store.
//
// Never logs the presigned URL or the object key.
import {
  describeErrorForLog,
  getImageForServing,
  StorageNotConfiguredError,
} from "@/modules/media/service";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const served = await getImageForServing(id);
    if (!served) return new Response(null, { status: 404, headers: NO_STORE });

    if (served.kind === "redirect") {
      return new Response(null, {
        status: 302,
        headers: { Location: served.url, "Cache-Control": "public, max-age=300" },
      });
    }
    return new Response(new Blob([served.body as BlobPart]), {
      status: 200,
      headers: {
        "Content-Type": served.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    if (error instanceof StorageNotConfiguredError) {
      return new Response(null, { status: 503, headers: NO_STORE });
    }
    console.error(`[GET /media/:id] ${describeErrorForLog(error)}`);
    return new Response(null, { status: 500, headers: NO_STORE });
  }
}
