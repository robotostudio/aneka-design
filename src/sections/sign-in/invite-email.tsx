import { EmailFrame } from "./email-frame";
import { invite } from "./invite";

export function InviteEmail({ linkHref }: { linkHref: string }) {
  return (
    <EmailFrame
      subject={`${invite.from} invited you to ${invite.project}`}
      to={invite.email}
      body={`${invite.fromFirstName} wants you to write and edit posts with the team.`}
      action="Accept invite"
      href={linkHref}
      footnote={`It works once, for 7 days. If you don't know ${invite.fromFirstName}, you can ignore it.`}
    />
  );
}
