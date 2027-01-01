import { useState } from "react";

import Button from "@/components/ui/Button/Button";

import ConfirmDialog from "./ConfirmDialog";

import { leaveHousehold, type Member } from "../api/members";

type LeaveHouseholdProps = {
  /** Longest-standing first. */
  members: Member[];
  userId?: string;
  onLeft: () => void;
};

const LeaveHousehold = ({ members, userId, onLeft }: LeaveHouseholdProps) => {
  const [isOpen, setIsOpen] = useState(false);
  // Everyone else may have left since the list was loaded
  const [isFoundAlone, setIsFoundAlone] = useState(false);

  const others = members.filter((member) => member.id !== userId);
  const isLast = others.length === 0 || isFoundAlone;
  const isOwner = members.some(
    (member) => member.id === userId && member.isOwner,
  );

  const open = () => {
    setIsFoundAlone(false);
    setIsOpen(true);
  };

  const leave = async () => {
    if (await leaveHousehold({ deleteIfLast: isLast })) {
      onLeft();
    } else {
      setIsFoundAlone(true);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">Leave this household</h2>
      <Button name="Leave household" variant="secondary" onClick={open} />
      {isOpen && (
        <ConfirmDialog
          title={isLast ? "Delete this household?" : "Leave this household?"}
          confirmLabel={isLast ? "Leave and delete" : "Leave"}
          errorMessage="You have not left. Check your connection and try again."
          onConfirm={leave}
          onCancel={() => setIsOpen(false)}
        >
          {isLast ? (
            <>
              <p>
                You are the last member. If you leave, the household and all its
                data will be deleted, including its recipes, meal plans, and
                shopping lists.
              </p>
              <p className="font-semibold">This cannot be undone.</p>
            </>
          ) : (
            <>
              <p>
                You will lose access straight away, and any invites you sent
                that are still open will be cancelled. Everything you added
                stays.
              </p>
              {isOwner && <p>{others[0].displayName} will become the owner.</p>}
              <p>To come back, you will need a new invite.</p>
            </>
          )}
        </ConfirmDialog>
      )}
    </section>
  );
};

export default LeaveHousehold;
