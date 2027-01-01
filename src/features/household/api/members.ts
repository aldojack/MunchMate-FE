import { supabase } from "@/config/supabase";

export type Member = {
  id: string;
  displayName: string;
  joinedAt: string;
  /** The only member who can remove someone else. */
  isOwner: boolean;
};

type MemberRow = {
  user_id: string;
  joined_at: string;
  is_owner: boolean;
  profiles: { display_name: string | null } | null;
};

/** Everyone in the signed-in person's household, longest-standing first. */
export const getMembers = async (): Promise<Member[]> => {
  const { data, error } = await supabase
    .from("household_members")
    .select("user_id, joined_at, is_owner, profiles(display_name)")
    .order("joined_at")
    .overrideTypes<MemberRow[], { merge: false }>();
  if (error) throw error;
  return data.map((row) => ({
    id: row.user_id,
    displayName: row.profiles?.display_name ?? "",
    joinedAt: row.joined_at,
    isOwner: row.is_owner,
  }));
};

/** Changes the signed-in person's own name. */
export const saveDisplayName = async (displayName: string): Promise<void> => {
  const { error } = await supabase.rpc("set_display_name", {
    display_name: displayName,
  });
  if (error) throw error;
};

/**
 * False when this is the last member and they have not agreed to delete the
 * household, in which case nothing has changed.
 */
export const leaveHousehold = async ({
  deleteIfLast,
}: {
  deleteIfLast: boolean;
}): Promise<boolean> => {
  const { data, error } = await supabase.rpc("leave_household", {
    delete_if_last: deleteIfLast,
  });
  if (error) throw error;
  return data === "left";
};

/** Only works for the owner. Does nothing if that person has already gone. */
export const removeMember = async (id: string): Promise<void> => {
  const { error } = await supabase.rpc("remove_member", { member_id: id });
  if (error) throw error;
};
