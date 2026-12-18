import MusicPlayer from "../MusicPlayer/MusicPlayer";
import { Card, CardContent } from "../ui/card";

export default function MusicBarV2({ control }: { control: React.JSX.Element }) {
  return (
    <div className="bottom-bar bg-page">
      <div className="flex justify-center px-3 pb-3">{control}</div>
      <Card className="h-[60px] rounded-none border-x-0 border-b-0 bg-card py-0 shadow-md">
        <CardContent className="flex h-full items-center justify-center">
          <MusicPlayer />
        </CardContent>
      </Card>
    </div>
  );
}
