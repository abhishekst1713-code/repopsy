"use client";

import { usePagePosition } from "@/components/report/paginator/context";
import { DisclaimerPage } from "@/components/report/closing/DisclaimerPage";
import { AboutInfopacePage } from "@/components/report/closing/AboutInfopacePage";
import { ThankYouPage } from "@/components/report/closing/ThankYouPage";

/**
 * The three shared closing pages are fixed artwork, identical across all
 * nine tools and not to be edited. They take their page number as a prop,
 * which the paginator only knows once the body has been laid out -- so this
 * thin client wrapper reads it from context and hands it over.
 */
export function ClosingPage({ which, toolName }: { which: "disclaimer" | "about" | "thanks"; toolName: string }) {
  const { pageNumber, totalPages } = usePagePosition();

  if (which === "disclaimer") {
    return <DisclaimerPage pageNumber={pageNumber} totalPages={totalPages} toolName={toolName} />;
  }
  if (which === "about") {
    return <AboutInfopacePage pageNumber={pageNumber} totalPages={totalPages} toolName={toolName} />;
  }
  return <ThankYouPage pageNumber={pageNumber} totalPages={totalPages} toolName={toolName} />;
}
