import { useState } from "react";

import Button from "@/components/ui/Button/Button";
import FormField from "@/components/ui/FormField/FormField";
import Message from "@/components/ui/Message/Message";

const InviteLink = ({ link }: { link: string }) => {
  const [result, setResult] = useState<string | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setResult("Link copied.");
    } catch {
      setResult("The link could not be copied. Select it and copy it instead.");
    }
  };

  // Opens the phone's own share menu, which includes WhatsApp
  const share = async () => {
    try {
      await navigator.share({
        text: "Join my household on MunchMate",
        url: link,
      });
    } catch {
      // Closing the share menu also ends up here, and the link is still shown
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <FormField
        id="invite-link"
        label="Invite link"
        hint="Send it now: it is not shown again after you leave this page."
        readOnly
        value={link}
        onFocus={(event) => event.target.select()}
      />
      <div className="flex gap-3">
        <Button name="Copy link" onClick={copy} />
        {"share" in navigator && <Button name="Share" onClick={share} />}
      </div>
      {result && <Message>{result}</Message>}
    </div>
  );
};

export default InviteLink;
