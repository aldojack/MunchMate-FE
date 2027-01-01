import { useState } from "react";

import Button from "@/components/ui/Button/Button";
import Message from "@/components/ui/Message/Message";

import InviteLink from "./InviteLink";

import {
  cancelInvitation,
  createInvitation,
  type SentInvitation,
} from "../api/invitations";
import { formatDateTime } from "../utils/formatDateTime";

/** Worded for the person looking at it, who may be the one who was invited. */
const describe = (invitation: SentInvitation): string => {
  const { status, invitedName, invitedIsMe, senderName } = invitation;
  const name = invitedIsMe
    ? "you"
    : (invitedName ?? "someone who has not given a name");
  switch (status) {
    case "awaiting":
      return "Awaiting: nobody has opened the link yet";
    case "opened":
      return `Opened by ${name}`;
    case "accepted":
      return invitedIsMe
        ? `Invited by ${senderName ?? "a former member"}`
        : `Accepted by ${name}`;
    case "declined":
      return `Declined by ${name}`;
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
  }
};

type InvitationsProps = {
  invitations: SentInvitation[];
  /** Called when the list may be out of date. */
  onChange: () => void;
};

const Invitations = ({ invitations, onChange }: InvitationsProps) => {
  const [created, setCreated] = useState<{ id: string; link: string } | null>(
    null,
  );
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invite = async () => {
    setIsBusy(true);
    setError(null);
    try {
      setCreated(await createInvitation());
      onChange();
    } catch (error) {
      console.error("Could not create an invite", error);
      setError(
        "The invite was not created. Check your connection and try again.",
      );
    }
    setIsBusy(false);
  };

  const cancel = async (id: string) => {
    setIsBusy(true);
    setError(null);
    try {
      if (!(await cancelInvitation(id))) {
        setError("That invite can no longer be cancelled.");
      }
      if (created?.id === id) setCreated(null);
      onChange();
    } catch (error) {
      console.error("Could not cancel the invite", error);
      setError(
        "The invite was not cancelled. Check your connection and try again.",
      );
    }
    setIsBusy(false);
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">Invites</h2>
      <p>Each link lets one person join, and lasts seven days.</p>
      {error && <Message tone="error">{error}</Message>}
      {created && <InviteLink key={created.id} link={created.link} />}
      <Button
        name={created ? "Create another invite link" : "Create invite link"}
        onClick={invite}
        disabled={isBusy}
      />
      <ul className="flex flex-col gap-3">
        {invitations.map((invitation) => {
          const createdAt = formatDateTime(invitation.createdAt);
          const isPending =
            invitation.status === "awaiting" || invitation.status === "opened";
          return (
            <li
              key={invitation.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-accent p-3"
            >
              <div>
                <p>{describe(invitation)}</p>
                <p className="text-sm text-text/70">
                  Created {createdAt}
                  {invitation.senderIsMe && " by you"}
                  {!invitation.senderIsMe &&
                    !invitation.invitedIsMe &&
                    invitation.senderName &&
                    ` by ${invitation.senderName}`}
                </p>
                {isPending && (
                  <p className="text-sm text-text/70">
                    Expires {formatDateTime(invitation.expiresAt)}
                  </p>
                )}
              </div>
              {isPending && (
                <Button
                  name="Cancel"
                  variant="secondary"
                  aria-label={`Cancel invite created ${createdAt}`}
                  onClick={() => cancel(invitation.id)}
                  disabled={isBusy}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default Invitations;
