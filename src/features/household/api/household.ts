import { supabase } from "@/config/supabase";

export type HouseholdStatus =
  | { kind: "member" }
  | { kind: "none"; canCreate: boolean; displayName: string };

/** Whether this account is in a household and, if not, whether it may create one. */
export const getHouseholdStatus = async (
  userId: string,
): Promise<HouseholdStatus> => {
  const membership = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (membership.error) throw membership.error;
  if (membership.data) return { kind: "member" };

  const [profile, approval] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", userId)
      .maybeSingle(),
    supabase.rpc("can_create_household"),
  ]);
  if (profile.error) throw profile.error;
  if (approval.error) throw approval.error;

  return {
    kind: "none",
    canCreate: approval.data === true,
    displayName: profile.data?.display_name ?? "",
  };
};

// Raised by create_household in the database
const NOT_APPROVED = "MM001";
const ALREADY_IN_HOUSEHOLD = "MM002";

export type CreateHouseholdResult =
  | "created"
  | "not-approved"
  | "already-in-household"
  | "failed";

export const createHousehold = async (
  displayName: string,
): Promise<CreateHouseholdResult> => {
  const { error } = await supabase.rpc("create_household", {
    display_name: displayName,
  });
  if (!error) return "created";
  if (error.code === NOT_APPROVED) return "not-approved";
  if (error.code === ALREADY_IN_HOUSEHOLD) return "already-in-household";
  return "failed";
};
