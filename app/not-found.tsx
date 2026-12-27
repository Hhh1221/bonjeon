import Link from "next/link";

export default function NotFound() {
  return (
    <main className="stage wrap">
      <h1>이 대조 화면은 목록에 없습니다</h1>
      <p>주소를 다시 확인하거나 창업 본전 첫 화면으로 돌아가 주세요.</p>
      <p>
        <Link className="btn" href="/">
          창업 본전 처음으로
        </Link>
      </p>
    </main>
  );
}
