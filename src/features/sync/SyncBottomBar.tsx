import { MusicPlayer } from "@/features/player/MusicPlayer";

export function SyncBottomBar({ control }: { control: React.JSX.Element }) {
  return (
    <div className="border-t bg-page">
      <div className="mx-auto w-full max-w-3xl space-y-3 px-4 pt-3 pb-3 sm:px-5">
        {control}
        <MusicPlayer />
      </div>
    </div>
  );
}
