import { HomeHeader } from "@/features/home/HomeHeader";
import { Welcome } from "@/features/home/Welcome";
import { Workspace } from "@/features/home/Workspace";
import { SiteInfo } from "@/features/site/SiteInfo";
import { song } from "@/models";

export function HomePage() {
  const hasSong = song.use((s) => s.file !== null);

  // With a song the page is a fixed-height workspace: only the lyrics box scrolls. While typing on a phone the
  // keyboard takes half of it, so everything but the player and the box steps aside (`typing:` in index.css).
  if (hasSong) {
    return (
      <div className="group/page flex h-dvh flex-col bg-page">
        <div className="typing:hidden">
          <HomeHeader />
        </div>
        <main className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col px-5">
          <Workspace />
        </main>
      </div>
    );
  }

  return (
    <>
      <div className="flex min-h-dvh flex-col bg-page">
        <HomeHeader />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-6">
          <Welcome />
        </main>
      </div>
      <SiteInfo />
    </>
  );
}
