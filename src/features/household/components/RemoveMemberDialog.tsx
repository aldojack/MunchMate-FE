import ConfirmDialog from "./ConfirmDialog";

import { type Member, removeMember } from "../api/members";

type RemoveMemberDialogProps = {
  member: Member;
  onRemoved: () => void;
  onCancel: () => void;
};

const RemoveMemberDialog = ({
  member,
  onRemoved,
  onCancel,
}: RemoveMemberDialogProps) => (
  <ConfirmDialog
    title={`Remove ${member.displayName}?`}
    confirmLabel="Remove"
    errorMessage={`${member.displayName} was not removed. Check your connection and try again.`}
    onConfirm={async () => {
      await removeMember(member.id);
      onRemoved();
    }}
    onCancel={onCancel}
  >
    <p>
      They will lose access to this household straight away, and any invites
      they sent that are still open will be cancelled.
    </p>
    <p>Everything they added stays. You can invite them again later.</p>
  </ConfirmDialog>
);

export default RemoveMemberDialog;
