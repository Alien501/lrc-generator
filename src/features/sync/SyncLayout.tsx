type SyncLayoutProps = {
  topBar: React.JSX.Element;
  mainContent: React.JSX.Element;
  bottomBar: React.JSX.Element;
};

/** Top bar, scrolling lyrics, and a bottom area that grows to fit its controls so nothing hides behind the player.
 *  The column never grows past the screen, however long a title or line is. */
export function SyncLayout({ topBar, mainContent, bottomBar }: SyncLayoutProps) {
  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[60px_1fr_auto] overflow-hidden bg-page select-none">
      {topBar}
      <div className="overflow-y-auto bg-page">
        <div className="mx-auto h-full w-full max-w-3xl space-y-1 px-3 py-3 sm:px-5">{mainContent}</div>
      </div>
      {bottomBar}
    </div>
  );
}
