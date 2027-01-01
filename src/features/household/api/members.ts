import { supabase } from "@/config/supabase";

export type Member = { id: string; displayName: string };

type MemberRow = {
  user_id: string;
  profiles: { display_name: string | null } | null;
};

/** Everyone in the signed-in person's household, longest-standing first. */
export const getMembers = async (): Promise<Member[]> => {
  const { data, error } = await supabase
    .from("household_members")
    .select("user_id, profiles(display_name)")
    .order("joined_at")
    .overrideTypes<MemberRow[], { merge: false }>();
  if (error) throw error;
  return data.map((row) => ({
    id: row.user_id,
    displayName: row.profiles?.display_name ?? "",
  }));
};

/** Changes the signed-in person's own name. */
export const saveDisplayName = async (displayName: string): Promise<void> => {
  const { error } = await supabase.rpc("set_display_name", {
    display_name: displayName,
  });
  if (error) throw error;
};
