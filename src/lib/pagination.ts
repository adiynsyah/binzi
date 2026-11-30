// List pagination constants shared by all modules (A-08).
// Single source of truth for the 9-items-per-page design decision.
// src/components/ui/pagination.tsx still carries its own copy — switching it
// to import from here is tracked as leftover work in the A-08 PR.
export const PAGE_SIZE = 9;

/** Zero-based offset for a 1-based page number. */
export function offsetForPage(page: number): number {
  return (page - 1) * PAGE_SIZE;
}

/** Rows per page of the CMS admin tables (card S5-06 decision 7) — the
 *  catalog's 9 suits cards, not a table. Clients never choose it. */
export const CMS_TABLE_PAGE_SIZE = 25;

/**
 * Resolves a requested 1-based page against a total: totalPages is at
 * least 1 (total 0 → page 1, offset 0), and a page past the end falls to
 * the last page instead of an error.
 */
export function pageWindow(
  total: number,
  requested: number,
  pageSize: number,
): { page: number; totalPages: number; offset: number } {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requested), totalPages);
  return { page, totalPages, offset: (page - 1) * pageSize };
}
