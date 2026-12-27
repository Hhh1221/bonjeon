import { contestOg, ogSize, ogType } from "@/lib/og";

export const size = ogSize;
export const contentType = ogType;
export const alt = "창업 본전";

export default function OpenGraphImage() {
  return contestOg();
}
