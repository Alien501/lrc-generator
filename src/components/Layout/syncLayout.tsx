type SyncLayoutProps = {
  topBar: React.JSX.Element;
  mainContent: React.JSX.Element;
  bottomBar: React.JSX.Element;
};

/** Top bar, scrolling lyrics, and a bottom area that grows to fit its controls so nothing hides behind the player.
 *  The column never grows past the screen, however long a title or line is. */
export default function SyncLayout({ topBar, mainContent, bottomBar }: SyncLayoutProps) {
  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[60px_1fr_auto] overflow-hidden">
      {topBar}
      <div className="overflow-y-auto bg-page">
        <div className="mx-auto my-2 h-full w-[95%] sm:w-[80%]">{mainContent}</div>
      </div>
      {bottomBar}
    </div>
  );
}
