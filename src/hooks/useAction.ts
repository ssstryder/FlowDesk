import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { errorText } from "@/lib/errors";
import { toast } from "@/stores/toast";

interface Options<A, R> {
  /** Already translated success message, or a function of the result (return null for no toast). */
  success?: string | ((result: R, arg: A) => string | null);
  onSuccess?: (result: R, arg: A) => void;
}

/** A backend mutation with a translated error toast. */
export function useAction<A = void, R = unknown>(fn: (arg: A) => Promise<R>, options: Options<A, R> = {}) {
  const { t } = useTranslation();
  return useMutation<R, unknown, A>({
    mutationFn: fn,
    onError: (e) => toast("error", errorText(t, e)),
    onSuccess: (result, arg) => {
      const text = typeof options.success === "function" ? options.success(result, arg) : options.success;
      if (text) toast("success", text);
      options.onSuccess?.(result, arg);
    },
  });
}
