import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { type ReactNode, useState } from "react";

import Button from "@/components/ui/Button/Button";
import Message from "@/components/ui/Message/Message";

type ConfirmDialogProps = {
  title: string;
  confirmLabel: string;
  /** Shown if confirming fails, leaving the dialog open to try again. */
  errorMessage: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  children: ReactNode;
};

/** Open for as long as it is rendered. */
const ConfirmDialog = ({
  title,
  confirmLabel,
  errorMessage,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) => {
  const [isBusy, setIsBusy] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const confirm = async () => {
    setIsBusy(true);
    setHasFailed(false);
    try {
      await onConfirm();
    } catch (error) {
      console.error(errorMessage, error);
      setHasFailed(true);
    }
    setIsBusy(false);
  };

  return (
    <Dialog
      open
      onClose={isBusy ? undefined : onCancel}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle sx={{ overflowWrap: "anywhere" }}>{title}</DialogTitle>
      <DialogContent>
        <div className="flex flex-col gap-3 text-text [overflow-wrap:anywhere]">
          {children}
          {hasFailed && <Message tone="error">{errorMessage}</Message>}
        </div>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button name="Cancel" onClick={onCancel} disabled={isBusy} />
        <Button
          name={confirmLabel}
          variant="secondary"
          onClick={confirm}
          disabled={isBusy}
        />
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;
