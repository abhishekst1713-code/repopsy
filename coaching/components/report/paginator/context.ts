"use client";

import { createContext, useContext } from "react";

/** Page number + document total for the page currently being rendered. */
export interface PagePosition {
  pageNumber: number;
  totalPages: number;
}

export const PagePositionContext = createContext<PagePosition>({
  pageNumber: 1,
  totalPages: 1,
});

export function usePagePosition(): PagePosition {
  return useContext(PagePositionContext);
}

/**
 * Map of section id -> the page number that section starts on. Populated
 * only after the paginator has measured and packed the document, which is
 * why the contents list is a client component reading this rather than a
 * value computed on the server: the page a section lands on is a function
 * of how much the preceding sections actually measured.
 */
export const SectionPagesContext = createContext<Record<string, number>>({});

export function useSectionPages(): Record<string, number> {
  return useContext(SectionPagesContext);
}
