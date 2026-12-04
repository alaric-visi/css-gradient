/** The live region is always mounted so screen readers announce each new message. */
export function Toast({ message }: { message: string | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] flex justify-center px-4 max-md:bottom-auto max-md:top-16"
    >
      {message && (
        <div className="rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground shadow-xl">
          {message}
        </div>
      )}
    </div>
  );
}
