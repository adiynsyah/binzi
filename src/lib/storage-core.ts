// Pure core of the R2 storage layer (card A-17).
//
// Shape patterns for the R2_* variables, shared by the server env schema
// (src/config/env.server.ts) and the storage:check script so both accept
// exactly the same values.

/** Cloudflare account ID: 32 lowercase hexadecimal characters. */
export const R2_ACCOUNT_ID_PATTERN = /^[a-f0-9]{32}$/;

/** R2 bucket name: lowercase letters, digits and hyphens, 3–63 chars. */
export const R2_BUCKET_PATTERN = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
