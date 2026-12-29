import { useMemo } from "react";
import { useLocation, useNavigate, useSearchParams as useRRSearchParams } from "react-router-dom";

/** next/navigation → react-router equivalents. */
export function useRouter() {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, { replace: true }),
      back: () => navigate(-1),
      forward: () => navigate(1),
      refresh: () => {},
      prefetch: () => {},
    }),
    [navigate],
  );
}
export const usePathname = () => useLocation().pathname;
export const useSearchParams = () => useRRSearchParams()[0];
export function notFound(): never {
  throw new Error("Not found");
}
export function redirect(href: string): never {
  window.location.assign(href);
  throw new Error("redirect");
}
