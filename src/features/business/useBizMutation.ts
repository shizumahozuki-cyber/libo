"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { useT } from "@/i18n";

export function useBizMutation<V>(id: string, fn: (v: V) => Promise<unknown>, success: string) {
  const t = useT();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      toast.success(success);
      void qc.invalidateQueries({ queryKey: ["manage", id] });
      void qc.invalidateQueries({ queryKey: ["business"] });
    },
    onError: (e) => toast.error(t(e.message)),
  });
}
export { api };
