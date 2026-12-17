"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, usersApi } from "@/lib/api";
import type { User, UserInput } from "@/types/user";

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/**
 * Owns the list of users fetched from the API: loading and error state,
 * and keeping the list up to date after create / update / delete.
 */
export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // The request currently in flight. Starting a new one cancels it, so an older,
  // slower response can never overwrite a newer one (race condition).
  const requestRef = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    setIsLoading(true);
    setError(null);

    try {
      const data = await usersApi.list(controller.signal);
      setUsers(data);
    } catch (err) {
      if (isAbortError(err)) {
        return; // replaced by a newer request; nothing to show
      }
      setError(err instanceof ApiError ? err.message : "Could not load users.");
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    // Load once on mount; cancel the request if the component unmounts.
    const timer = setTimeout(() => void reload(), 0);
    return () => {
      clearTimeout(timer);
      requestRef.current?.abort();
    };
  }, [reload]);

  /**
   * A list request that started before a create/update/delete may return the old data
   * and undo our local change, so restart it to get a fresh copy.
   */
  const restartPendingLoad = useCallback(() => {
    if (requestRef.current !== null) {
      void reload();
    }
  }, [reload]);

  const createUser = useCallback(
    async (input: UserInput): Promise<User> => {
      const created = await usersApi.create(input);
      // Newest first, matching the order the API returns.
      setUsers((current) => [created, ...current]);
      restartPendingLoad();
      return created;
    },
    [restartPendingLoad],
  );

  const updateUser = useCallback(
    async (id: number, input: UserInput): Promise<User> => {
      try {
        const updated = await usersApi.update(id, input);
        setUsers((current) => current.map((user) => (user.id === id ? updated : user)));
        restartPendingLoad();
        return updated;
      } catch (err) {
        // Someone else deleted this user: remove it from the list too.
        if (err instanceof ApiError && err.status === 404) {
          setUsers((current) => current.filter((user) => user.id !== id));
        }
        throw err;
      }
    },
    [restartPendingLoad],
  );

  /** Returns "already-deleted" when the user was removed by someone else first. */
  const deleteUser = useCallback(
    async (id: number): Promise<"deleted" | "already-deleted"> => {
      let result: "deleted" | "already-deleted" = "deleted";

      try {
        await usersApi.remove(id);
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) {
          throw err;
        }
        result = "already-deleted";
      }

      setUsers((current) => current.filter((user) => user.id !== id));
      restartPendingLoad();
      return result;
    },
    [restartPendingLoad],
  );

  return { users, isLoading, error, reload, createUser, updateUser, deleteUser };
}
