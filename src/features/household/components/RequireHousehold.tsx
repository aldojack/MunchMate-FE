import { type ReactNode, useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router";

import Button from "@/components/ui/Button/Button";
import Loading from "@/components/ui/Loading/Loading";
import Message from "@/components/ui/Message/Message";
import PageCard from "@/components/ui/PageCard/PageCard";
import useAuthContext from "@/hooks/useAuthContext";

import CreateHouseholdForm from "./CreateHouseholdForm";

import { getHouseholdStatus, type HouseholdStatus } from "../api/household";
import RecheckHouseholdContext from "../context/RecheckHouseholdContext";

type State = HouseholdStatus | { kind: "loading" } | { kind: "error" };

/**
 * Shows the page only to members of a household. Everyone else is offered a
 * household or told about the private trial, at the same address, so the page
 * they asked for opens as soon as they have one.
 *
 * This only chooses the screen. The database enforces the same rules.
 */
const RequireHousehold = ({ header }: { header: ReactNode }) => {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  const email = session?.user.email;
  const [state, setState] = useState<State>({ kind: "loading" });

  const load = useCallback(async () => {
    if (!userId) return;
    setState({ kind: "loading" });
    try {
      setState(await getHouseholdStatus(userId));
    } catch (error) {
      console.error("Could not load the household", error);
      setState({ kind: "error" });
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.kind === "member") {
    return (
      <RecheckHouseholdContext.Provider value={load}>
        <Outlet />
      </RecheckHouseholdContext.Provider>
    );
  }
  if (state.kind === "loading") return <Loading />;

  return (
    <div className="bg-background text-text min-h-dvh">
      {header}
      {state.kind === "error" && (
        <PageCard title="Something went wrong">
          <Message tone="error">
            Your household could not be loaded. Check your connection and try
            again.
          </Message>
          <Button name="Try again" onClick={load} />
        </PageCard>
      )}
      {state.kind === "none" && (
        <PageCard
          title={state.canCreate ? "Create your household" : "Private trial"}
        >
          {state.canCreate ? (
            <CreateHouseholdForm
              initialName={state.displayName}
              onChange={load}
            />
          ) : (
            <p>
              MunchMate is in a private trial. If you&apos;ve been invited, open
              your invite link.
            </p>
          )}
          <p className="text-sm text-text/70">Signed in as {email}</p>
        </PageCard>
      )}
    </div>
  );
};

export default RequireHousehold;
