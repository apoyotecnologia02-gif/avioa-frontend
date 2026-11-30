"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/axios";

export interface ScheduledBirthdayMessage {
  scheduledBirthdayMessageId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublishedBirthdayPost {
  feedPostId: string;
  content: string;
  createdAt: string;
}

export interface MonthBirthday {
  userId: string;
  name: string;
  department: string | null;
  position: string | null;
  avatarUrl: string | null;
  birthDate: string;
  day: number;
  year: number;
  month: number;
  alreadyPassed: boolean;
  scheduledMessage: ScheduledBirthdayMessage | null;
  publishedPost: PublishedBirthdayPost | null;
}

interface UseBirthdayMonthParams {
  month: number;
  year: number;
}

export function useBirthdayMonth({ month, year }: UseBirthdayMonthParams) {
  const [data, setData] = useState<MonthBirthday[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mutatingUserId, setMutatingUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get<MonthBirthday[]>("/birthdays/month", {
        params: { month, year },
        skip401Redirect: true,
      });

      setData(data);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        err?.message ??
        "No se pudieron cargar los cumpleaños del mes.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    void load();
  }, [load]);

  const upsertMessage = useCallback(
    async (userId: string, content: string) => {
      setMutatingUserId(userId);
      try {
       await api.put(`/birthdays/scheduled/${userId}`, { year, content });
        // refresco optimista local
        setData((prev) =>
          prev.map((b) =>
            b.userId === userId
              ? {
                  ...b,
                  scheduledMessage: {
                    scheduledBirthdayMessageId:
                      b.scheduledMessage?.scheduledBirthdayMessageId ?? "local",
                    content,
                    createdAt:
                      b.scheduledMessage?.createdAt ?? new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  },
                }
              : b,
          ),
        );
        return true;
      } catch {
        return false;
      } finally {
        setMutatingUserId(null);
      }
    },
    [year],
  );

  const deleteMessage = useCallback(
    async (userId: string) => {
      setMutatingUserId(userId);
      try {
        await api.delete(`/birthdays/scheduled/${userId}`, {
          params: { year },
        });
        setData((prev) =>
          prev.map((b) =>
            b.userId === userId ? { ...b, scheduledMessage: null } : b,
          ),
        );
        return true;
      } catch {
        return false;
      } finally {
        setMutatingUserId(null);
      }
    },
    [year],
  );

  const stats = useMemo(() => {
    const total = data.length;
    const prepared = data.filter((b) => b.scheduledMessage).length;
    const published = data.filter((b) => b.publishedPost).length;
    return { total, prepared, published };
  }, [data]);

  return {
    data,
    isLoading,
    error,
    mutatingUserId,
    stats,
    reload: load,
    upsertMessage,
    deleteMessage,
  };
}
