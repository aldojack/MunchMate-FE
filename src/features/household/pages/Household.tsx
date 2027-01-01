import { useCallback, useContext, useEffect, useState } from "react";

import Button from "@/components/ui/Button/Button";
import Loading from "@/components/ui/Loading/Loading";
import Message from "@/components/ui/Message/Message";
import PageCard from "@/components/ui/PageCard/PageCard";
import useAuthContext from "@/hooks/useAuthContext";

import { getSentInvitations, type SentInvitation } from "../api/invitations";
import { getMembers, type Member } from "../api/members";
import EditNameForm from "../components/EditNameForm";
import Invitations from "../components/Invitations";
import LeaveHousehold from "../components/LeaveHousehold";
import MembersTable from "../components/MembersTable";
import RemoveMemberDialog from "../components/RemoveMemberDialog";
import RecheckHouseholdContext from "../context/RecheckHouseholdContext";

type Details = { members: Member[]; invitations: SentInvitation[] };

const Household = () => {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  const recheckHousehold = useContext(RecheckHouseholdContext);
  const [details, setDetails] = useState<Details | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);

  // Keeps showing the last details while it reloads
  const load = useCallback(async () => {
    try {
      const [members, invitations] = await Promise.all([
        getMembers(),
        getSentInvitations(),
      ]);
      // Removed by the owner, or left in another tab
      if (!members.some((member) => member.id === userId)) {
        recheckHousehold();
        return;
      }
      setDetails({ members, invitations });
      setHasFailed(false);
    } catch (error) {
      console.error("Could not load the household", error);
      setHasFailed(true);
    }
  }, [userId, recheckHousehold]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!details && !hasFailed) return <Loading />;

  const me = details?.members.find((member) => member.id === userId);

  return (
    <PageCard title="Your household">
      {hasFailed && (
        <>
          <Message tone="error">
            The latest details could not be loaded. Check your connection and
            try again.
          </Message>
          <Button name="Try again" onClick={load} />
        </>
      )}
      {details && (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">Members</h2>
            <MembersTable
              members={details.members}
              userId={userId}
              onRemove={setMemberToRemove}
            />
            {memberToRemove && (
              <RemoveMemberDialog
                member={memberToRemove}
                onRemoved={() => {
                  setMemberToRemove(null);
                  void load();
                }}
                onCancel={() => setMemberToRemove(null)}
              />
            )}
            <EditNameForm initialName={me?.displayName ?? ""} onSaved={load} />
          </section>
          <Invitations invitations={details.invitations} onChange={load} />
          <LeaveHousehold
            members={details.members}
            userId={userId}
            onLeft={recheckHousehold}
          />
        </>
      )}
    </PageCard>
  );
};

export default Household;
