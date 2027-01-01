import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import Button from "@/components/ui/Button/Button";
import Loading from "@/components/ui/Loading/Loading";
import Message from "@/components/ui/Message/Message";
import PageCard from "@/components/ui/PageCard/PageCard";
import useAuthContext from "@/hooks/useAuthContext";

import {
  acceptInvitation,
  declineInvitation,
  openInvitation,
  type ReceivedInvitation,
} from "../api/invitations";
import NameField from "../components/NameField";
import { formatDateTime } from "../utils/formatDateTime";

type State = ReceivedInvitation | { status: "loading" } | { status: "error" };

const closedMessages = {
  member:
    "You already belong to this household. Opening the link has not changed the invite.",
  taken:
    "This invite was opened with a different account. Sign in with that account, or ask for a new link.",
  used: "This invite has already been used. Ask for a new link.",
  declined:
    "This invite was declined, so the link no longer works. Ask for a new one if you change your mind.",
  cancelled: "This invite was cancelled. Ask for a new link.",
  expired: "This invite has expired. Ask for a new link.",
  "not-found":
    "This invite link is not valid. Check that you opened the whole link, or ask for a new one.",
} as const satisfies Record<
  Exclude<ReceivedInvitation["status"], "open">,
  string
>;

/** Works for anyone signed in, with or without a household. */
const AcceptInvite = () => {
  const { token = "" } = useParams();
  const { session } = useAuthContext();
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ status: "loading" });
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const invitation = await openInvitation(token);
      if (invitation.status === "open") setName(invitation.displayName);
      setState(invitation);
    } catch (error) {
      console.error("Could not open the invite", error);
      setState({ status: "error" });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAccept = async (event: FormEvent) => {
    event.preventDefault();
    const displayName = name.trim();
    if (!displayName) {
      setError("Enter your name.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      if (await acceptInvitation(token, displayName)) {
        navigate("/household", { replace: true });
        return;
      }
      // Something changed since the page opened, such as a cancellation
      await load();
    } catch (error) {
      console.error("Could not accept the invite", error);
      setError(
        "You have not joined yet. Check your connection and try again.",
      );
    }
    setIsSubmitting(false);
  };

  const handleDecline = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await declineInvitation(token);
      await load();
    } catch (error) {
      console.error("Could not decline the invite", error);
      setError(
        "The invite was not declined. Check your connection and try again.",
      );
    }
    setIsSubmitting(false);
  };

  if (state.status === "loading") return <Loading />;

  if (state.status === "error") {
    return (
      <PageCard title="Something went wrong">
        <Message tone="error">
          Your invite could not be opened. Check your connection and try again.
        </Message>
        <Button name="Try again" onClick={load} />
      </PageCard>
    );
  }

  const signedInAs = (
    <p className="text-sm text-text/70">Signed in as {session?.user.email}</p>
  );

  if (state.status !== "open") {
    return (
      <PageCard title="Household invite">
        <p>{closedMessages[state.status]}</p>
        {state.status === "member" && (
          <Link to="/household" className="text-primary underline">
            Go to your household
          </Link>
        )}
        {signedInAs}
      </PageCard>
    );
  }

  const declineButton = (
    <Button
      name="Decline"
      variant="secondary"
      onClick={handleDecline}
      disabled={isSubmitting}
    />
  );

  return (
    <PageCard title="Join a household">
      <p>
        {state.invitedBy ?? "Someone"} has invited you to share recipes, a meal
        plan, and a shopping list.
      </p>
      <p>
        You can decide now, or come back to this link before{" "}
        {formatDateTime(state.expiresAt)}.
      </p>
      {error && <Message tone="error">{error}</Message>}
      {state.inOtherHousehold ? (
        <>
          <Message>
            You already belong to another household. You must leave it before you
            can accept this invite. Then open this link again.
          </Message>
          <Link to="/household" className="text-primary underline">
            Go to your household
          </Link>
          {declineButton}
        </>
      ) : (
        <form onSubmit={handleAccept} className="flex flex-col gap-4">
          <NameField value={name} onChange={setName} />
          <div className="flex gap-3">
            <Button name="Accept" type="submit" disabled={isSubmitting} />
            {declineButton}
          </div>
        </form>
      )}
      {signedInAs}
    </PageCard>
  );
};

export default AcceptInvite;
