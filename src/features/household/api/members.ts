import { supabase } from "@/config/supabase";

export type Member = {
  id: string;
  displayName: string;
  joinedAt: string;
  /** For information only: every member has equal rights. */
  isCreator: boolean;
};

type MemberRow = {
  user_id: string;
  joined_at: string;
  profiles: { display_name: string | null } | null;
  households: { created_at: string } | null;
};

/** Everyone in the signed-in person's household, longest-standing first. */
export const getMembers = async (): Promise<Member[]> => {
  const { data, error } = await supabase
    .from("household_members")
    .select("user_id, joined_at, profiles(display_name), households(created_at)")
    .order("joined_at")
    .overrideTypes<MemberRow[], { merge: false }>();
  if (error) throw error;
  return data.map((row) => ({
    id: row.user_id,
    displayName: row.profiles?.display_name ?? "",
    joinedAt: row.joined_at,
    // create_household adds both in one transaction, so the times are identical
    isCreator: row.joined_at === row.households?.created_at,
  }));
};

/** Changes the signed-in person's own name. */
export const saveDisplayName = async (displayName: string): Promise<void> => {
  const { error } = await supabase.rpc("set_display_name", {
    display_name: displayName,
  });
  if (error) throw error;
};
