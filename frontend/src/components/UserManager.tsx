"use client";

import { useEffect, useState } from "react";
import { useUsers } from "@/hooks/useUsers";
import type { User, UserInput } from "@/types/user";
import { ConfirmDialog } from "./ConfirmDialog";
import { Modal } from "./Modal";
import { UserForm } from "./UserForm";
import { UsersTable, UsersTableSkeleton } from "./UsersTable";
import { Alert } from "./ui/Alert";
import { Button } from "./ui/Button";

type Dialog =
  | { kind: "create" }
  | { kind: "edit"; user: User }
  | { kind: "delete"; user: User }
  | null;

/** The users screen: list + create/edit modal + delete confirmation. */
export function UserManager() {
  const { users, isLoading, error, reload, createUser, updateUser, deleteUser } = useUsers();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Hide the success message after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const closeDialog = () => setDialog(null);
  const fullName = (user: User) => `${user.first_name} ${user.last_name}`;

  async function handleCreate(input: UserInput) {
    const created = await createUser(input);
    closeDialog();
    setNotice(`${fullName(created)} was added.`);
  }

  async function handleUpdate(id: number, input: UserInput) {
    const updated = await updateUser(id, input);
    closeDialog();
    setNotice(`${fullName(updated)} was updated.`);
  }

  async function handleDelete(user: User) {
    const result = await deleteUser(user.id);
    closeDialog();
    setNotice(
      result === "deleted"
        ? `${fullName(user)} was deleted.`
        : `${fullName(user)} had already been deleted.`,
    );
  }

  const isFirstLoad = isLoading && users.length === 0 && !error;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Users</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {isFirstLoad ? "Loading…" : `${users.length} ${users.length === 1 ? "user" : "users"}`}
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => void reload()} isLoading={isLoading && !isFirstLoad}>
            Refresh
          </Button>
          <Button onClick={() => setDialog({ kind: "create" })}>Add user</Button>
        </div>
      </header>

      <div className="space-y-4">
        {notice && <Alert tone="success">{notice}</Alert>}

        {error && (
          <Alert
            action={
              <Button variant="secondary" size="sm" onClick={() => void reload()} isLoading={isLoading}>
                Try again
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {isFirstLoad ? (
          <UsersTableSkeleton />
        ) : users.length > 0 ? (
          <UsersTable
            users={users}
            onEdit={(user) => setDialog({ kind: "edit", user })}
            onDelete={(user) => setDialog({ kind: "delete", user })}
          />
        ) : (
          !error && (
            <div className="rounded-lg border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
              <p className="font-medium text-zinc-900">No users yet</p>
              <p className="mt-1 text-sm text-zinc-500">Add the first user to get started.</p>
              <Button className="mt-4" onClick={() => setDialog({ kind: "create" })}>
                Add user
              </Button>
            </div>
          )
        )}
      </div>

      <Modal
        open={dialog?.kind === "create" || dialog?.kind === "edit"}
        title={dialog?.kind === "edit" ? "Edit user" : "Add user"}
        onClose={closeDialog}
      >
        {dialog?.kind === "edit" ? (
          <UserForm
            key={dialog.user.id}
            user={dialog.user}
            onSubmit={(input) => handleUpdate(dialog.user.id, input)}
            onCancel={closeDialog}
          />
        ) : (
          <UserForm onSubmit={handleCreate} onCancel={closeDialog} />
        )}
      </Modal>

      <ConfirmDialog
        open={dialog?.kind === "delete"}
        title="Delete user?"
        confirmLabel="Delete"
        message={
          dialog?.kind === "delete" && (
            <>
              <span className="font-medium text-zinc-900">{fullName(dialog.user)}</span> (
              {dialog.user.email}) will be removed from the list. This cannot be undone from the app.
            </>
          )
        }
        onConfirm={() => (dialog?.kind === "delete" ? handleDelete(dialog.user) : Promise.resolve())}
        onCancel={closeDialog}
      />
    </main>
  );
}
