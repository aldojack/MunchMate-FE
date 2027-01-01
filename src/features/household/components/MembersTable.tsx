import type { Member } from "../api/members";
import { formatDate } from "../utils/formatDateTime";

type MembersTableProps = { members: Member[]; userId?: string };

const MembersTable = ({ members, userId }: MembersTableProps) => (
  <table className="w-full border-collapse text-left">
    <thead>
      <tr className="border-b-2 border-accent">
        <th scope="col" className="py-2 pr-3 font-medium">
          Name
        </th>
        <th scope="col" className="py-2 font-medium">
          Joined
        </th>
      </tr>
    </thead>
    <tbody>
      {members.map((member) => (
        <tr key={member.id} className="border-b border-accent/40 align-top">
          <td className="break-words py-2 pr-3">
            {member.displayName}
            {member.id === userId && " (you)"}
            {member.isCreator && (
              <span className="block text-sm text-text/70">
                Created the household
              </span>
            )}
          </td>
          <td className="py-2">{formatDate(member.joinedAt)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export default MembersTable;
