"use client";

import { useRouter } from "next/navigation";

export function ErrorPanel({
  title,
  message,
  retryAfterSeconds,
}: {
  title: string;
  message: string;
  retryAfterSeconds?: number;
}) {
  const router = useRouter();
  return (
    <div className="wrap">
      <div className="error-box">
        <h1>{title}</h1>
        <p>{message}</p>
        {retryAfterSeconds ? <p>다시 시도까지 약 {retryAfterSeconds}초가 필요합니다.</p> : null}
        <button className="btn" type="button" onClick={() => router.refresh()}>
          다시 시도
        </button>
      </div>
    </div>
  );
}
