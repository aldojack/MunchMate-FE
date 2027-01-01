import { supabase } from "@/config/supabase";

/** An invite as the members of the household see it. */
export type SentInvitation = {
  id: string;
  status:
    | "awaiting"
    | "opened"
    | "accepted"
    | "declined"
    | "cancelled"
    | "expired";
  /** Empty until someone opens the link, or if they have not given a name. */
  invitedName: string | null;
  invitedIsMe: boolean;
  /** Empty if the sender has deleted their account. */
  senderName: string | null;
  senderIsMe: boolean;
  createdAt: string;
  expiresAt: string;
};

/** An invite as the person who opened the link sees it. */
export type ReceivedInvitation =
  | {
      status: "open";
      invitedBy: string | null;
      expiresAt: string;
      /** The invited person's own name, when their account has one. */
      displayName: string;
      inOtherHousehold: boolean;
    }
  | {
      status:
        | "member"
        | "taken"
        | "used"
        | "declined"
        | "cancelled"
        | "expired"
        | "not-found";
    };

type SentInvitationRow = {
  id: string;
  status: SentInvitation["status"];
  invited_name: string | null;
  invited_is_me: boolean;
  sender_name: string | null;
  sender_is_me: boolean;
  created_at: string;
  expires_at: string;
};

export const getSentInvitations = async (): Promise<SentInvitation[]> => {
  const { data, error } = await supabase.rpc("list_invitations");
  if (error) throw error;
  return (data as SentInvitationRow[]).map((row) => ({
    id: row.id,
    status: row.status,
    invitedName: row.invited_name,
    invitedIsMe: row.invited_is_me,
    senderName: row.sender_name,
    senderIsMe: row.sender_is_me,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }));
};

/** The link can only be built now: the database keeps no copy of it. */
export const createInvitation = async (): Promise<{
  id: string;
  link: string;
}> => {
  const { data, error } = await supabase.rpc("create_invitation");
  if (error) throw error;
  return { id: data.id, link: `${window.location.origin}/invite/${data.token}` };
};

/** False when the invite can no longer be cancelled. */
export const cancelInvitation = async (id: string): Promise<boolean> => {
  const { data, error } = await supabase.rpc("cancel_invitation", {
    invitation_id: id,
  });
  if (error) throw error;
  return data === true;
};

/** Ties the invite to the signed-in account, without joining the household. */
export const openInvitation = async (
  token: string,
): Promise<ReceivedInvitation> => {
  const { data, error } = await supabase.rpc("open_invitation", { token });
  if (error) throw error;
  if (data.status !== "open") return { status: data.status };
  return {
    status: "open",
    invitedBy: data.invited_by,
    expiresAt: data.expires_at,
    displayName: data.display_name ?? "",
    inOtherHousehold: data.in_other_household,
  };
};

/** False when the invite changed in the meantime, so it should be reloaded. */
export const acceptInvitation = async (
  token: string,
  displayName: string,
): Promise<boolean> => {
  const { data, error } = await supabase.rpc("accept_invitation", {
    token,
    display_name: displayName,
  });
  if (error) throw error;
  return data === "accepted";
};

/** Whatever the answer, the invite should be reloaded to show where it stands. */
export const declineInvitation = async (token: string): Promise<void> => {
  const { error } = await supabase.rpc("decline_invitation", { token });
  if (error) throw error;
};
