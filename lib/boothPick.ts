"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const BOOTH_TIMEOUT_MS = 10_000;
export const FTC_TABS = [
  { key: "places-cafes", name: "카페" },
  { key: "services-restaurant-brands", name: "외식" },
  { key: "places-dining", name: "식당" },
];

/** 부스 업종을 바꾼다. 새 기록을 받은 뒤에만 화면을 바꾸고, 빨리 여러 번 고르면 마지막 것만 쓴다. */
export function useBoothPick<T extends { categoryKey: string; categoryName: string }>(
  path: string,
  initial: T | null,
  initialNote: string,
  defaultKey: string,
  incomplete: boolean,
) {
  const [data, setData] = useState(initial);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(initial ? null : defaultKey);
  const [note, setNote] = useState(initialNote);
  const requestRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (key: string) => {
      requestRef.current?.abort();
      const request = new AbortController();
      requestRef.current = request;
      const timer = window.setTimeout(() => request.abort(), BOOTH_TIMEOUT_MS);
      setPendingKey(key);
      setNote("");
      let message = "";
      try {
        const response = await fetch(`${path}?category=${encodeURIComponent(key)}`, { signal: request.signal });
        const body = (await response.json()) as { ok: true; data: T } | { ok: false; message?: string };
        if (requestRef.current !== request) return;
        if (body.ok) setData(body.data);
        else message = body.message || "이 업종의 기록을 받지 못했습니다.";
      } catch {
        message = "이 업종의 기록을 받지 못했습니다.";
      } finally {
        window.clearTimeout(timer);
      }
      if (requestRef.current !== request) return;
      setPendingKey(null);
      setNote(message);
      setFailedKey(message ? key : null);
    },
    [path],
  );

  // 첫 HTML을 만들 때 빠진 기록이 있으면 한 번만 다시 받는다.
  useEffect(() => {
    if (incomplete) void load(defaultKey);
    return () => {
      const request = requestRef.current;
      requestRef.current = null;
      request?.abort();
    };
  }, [incomplete, load, defaultKey]);

  return { data, pendingKey, failedKey, note, load, shownKey: pendingKey || data?.categoryKey || defaultKey };
}
