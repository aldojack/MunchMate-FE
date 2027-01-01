import CrownIcon from "./CrownIcon";

import type { Member } from "../api/members";
import { formatDate } from "../utils/formatDateTime";

type MembersTableProps = { members: Member[]; userId?: string };

const MembersTable = ({ members, userId }: MembersTableProps) => (
  <div className="overflow-hidden rounded-lg border border-accent">
    <table className="w-full text-left">
      <thead className="bg-primary/10 text-sm">
        <tr>
          <th scope="col" className="px-4 py-2 font-medium">
            Name
          </th>
          <th scope="col" className="px-4 py-2 font-medium">
            Joined
          </th>
        </tr>
      </thead>
      <tbody>
        {members.map((member) => (
          <tr key={member.id} className="border-t border-accent/40">
            <td className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="break-words font-medium [overflow-wrap:anywhere]">
                  {member.displayName}
                </span>
                {member.id === userId && (
                  <span className="text-sm text-text/70">(you)</span>
                )}
                {member.isOwner && (
                  <span className="inline-flex items-center gap-1 text-sm">
                    <CrownIcon />
                    Owner
                  </span>
                )}
              </div>
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-sm text-text/70">
              {formatDate(member.joinedAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default MembersTable;
