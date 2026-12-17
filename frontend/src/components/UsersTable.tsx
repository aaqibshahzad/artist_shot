import { formatPhone } from "@/lib/phone";
import type { User } from "@/types/user";
import { Button } from "./ui/Button";

interface UsersTableProps {
  users: User[];
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

const HEADERS = ["Name", "Email", "Gender", "Telephone", "Age"];

export function UsersTable({ users, onEdit, onDelete }: UsersTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
          <tr>
            {HEADERS.map((header) => (
              <th key={header} scope="col" className="px-4 py-3 font-medium">
                {header}
              </th>
            ))}
            <th scope="col" className="px-4 py-3 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {users.map((user) => {
            const fullName = `${user.first_name} ${user.last_name}`;
            return (
              <tr key={user.id} className="hover:bg-zinc-50">
                <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-900">{fullName}</td>
                <td className="px-4 py-3 text-zinc-600">{user.email}</td>
                <td className="px-4 py-3 capitalize text-zinc-600">{user.gender}</td>
                <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
                  {user.telephone ? formatPhone(user.telephone) : <span className="text-zinc-400">—</span>}
                </td>
                <td className="px-4 py-3 tabular-nums text-zinc-600">{user.age}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onEdit(user)}
                      aria-label={`Edit ${fullName}`}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger-ghost"
                      size="sm"
                      onClick={() => onDelete(user)}
                      aria-label={`Delete ${fullName}`}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Placeholder rows shown while the first page of data loads. */
export function UsersTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
      role="status"
      aria-label="Loading users"
    >
      <div className="h-11 border-b border-zinc-200 bg-zinc-50" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-6 border-b border-zinc-100 px-4 py-4 last:border-0">
          <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-48 animate-pulse rounded bg-zinc-100" />
          <div className="h-4 w-16 animate-pulse rounded bg-zinc-100" />
          <div className="h-4 w-28 animate-pulse rounded bg-zinc-100" />
        </div>
      ))}
    </div>
  );
}
