import React from "react";

/**
 * Whitelist renderer for trusted static scenario strings in lib/decision/pages.ts.
 * Supports only <strong>, <em>, and <u> tags.
 * Pure React tree creation — does NOT use dangerouslySetInnerHTML.
 */
export function renderWhitelistHtml(
  input: string | undefined | null
): React.ReactNode {
  if (!input) return null;

  const tokens = input.split(/(<\/?(?:strong|em|u)>)/gi);
  if (tokens.length === 1) return input;

  let isStrong = false;
  let isEm = false;
  let isU = false;

  return tokens.map((token, index) => {
    const lower = token.toLowerCase();
    if (lower === "<strong>") {
      isStrong = true;
      return null;
    }
    if (lower === "</strong>") {
      isStrong = false;
      return null;
    }
    if (lower === "<em>") {
      isEm = true;
      return null;
    }
    if (lower === "</em>") {
      isEm = false;
      return null;
    }
    if (lower === "<u>") {
      isU = true;
      return null;
    }
    if (lower === "</u>") {
      isU = false;
      return null;
    }

    if (!token) return null;

    let node: React.ReactNode = token;
    if (isStrong) {
      node = <strong>{node}</strong>;
    }
    if (isEm) {
      node = <em>{node}</em>;
    }
    if (isU) {
      node = <u>{node}</u>;
    }

    return <React.Fragment key={index}>{node}</React.Fragment>;
  });
}
