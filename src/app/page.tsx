// Home: INTERACTUP, THE GROWTH UNIVERSE. A pinned 3D galaxy with scroll-driven story chapters, then "Choose your orbit".
// The previous home page is kept at /classic.
import Link from "next/link";
import { GalaxyExperience } from "@/components/galaxy/GalaxyExperience";
import { ChooseOrbit } from "@/components/galaxy/ChooseOrbit";

export default function Home() {
  return (
    <>
      <GalaxyExperience />
      <ChooseOrbit />
      <p className="px-4 pb-10 text-center text-sm text-white/55 [[data-theme=light]_&]:text-black/50">
        Prefer the classic layout? <Link href="/classic" className="underline underline-offset-4 hover:text-white">Open the classic home page</Link>
      </p>
    </>
  );
}
