"use client";

export function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <div className="field-err">⚠ {msg}</div>
  );
}
