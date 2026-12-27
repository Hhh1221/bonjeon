import { redirect } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export default async function EntityRedirect({ params }: Props) {
  const { id } = await params;
  redirect(`/brand/${encodeURIComponent(decodeURIComponent(id))}`);
}
