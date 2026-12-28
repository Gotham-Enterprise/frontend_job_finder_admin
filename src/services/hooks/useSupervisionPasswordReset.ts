import { useCallback, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supervisionUserApi } from "../api/supervisionUser";
import { showToast } from "../utils/toast";

/**
 * Confirm-then-send flow for emailing a supervisor or supervisee a password
 * reset link. Spread `modalProps` onto ResetPasswordModal.
 */
export const useSupervisionPasswordReset = () => {
  const [target, setTarget] = useState<{ id: string; fullName: string } | null>(null);

  const { mutate, isPending } = useMutation({
    mutationFn: (id: string) => supervisionUserApi.sendPasswordReset(id),
    onSuccess: (response) => {
      showToast.success(
        "Password Reset Email Sent",
        response.message || "A password reset link has been emailed to the user.",
      );
    },
    onError: (error: Error) => {
      showToast.error(
        "Password Reset Failed",
        error.message || "Failed to send the password reset email. Please try again.",
      );
    },
  });

  const open = useCallback((id: string, fullName: string) => setTarget({ id, fullName }), []);
  const close = useCallback(() => setTarget(null), []);
  const confirm = useCallback(() => {
    if (target) mutate(target.id, { onSettled: close });
  }, [target, mutate, close]);

  return {
    open,
    modalProps: {
      isOpen: target !== null,
      fullName: target?.fullName ?? "",
      onConfirm: confirm,
      onCancel: close,
      isLoading: isPending,
    },
  };
};
