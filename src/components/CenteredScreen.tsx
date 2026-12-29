import { Logo } from "./Logo";
export function CenteredScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[radial-gradient(circle_at_20%_0%,#FFE3C2_0%,var(--color-cream)_55%)]">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-safe">
        <div className="pt-6"><Logo size={34} /></div>
        <div className="flex flex-1 flex-col justify-center py-8">{children}</div>
      </main>
    </div>
  );
}
