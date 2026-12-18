import type { LyricsCredit } from "@/lib/providers";

/** "Lyrics from Unison · by NooBot", each part a link. Shown wherever fetched lyrics are shown. */
export default function CreditLine({ credit, className = "" }: { credit: LyricsCredit; className?: string }) {
  const link = "font-semibold underline underline-offset-2 hover:text-foreground";
  return (
    <p className={`text-xs text-muted-foreground ${className}`}>
      <a href={credit.url} target="_blank" rel="noopener noreferrer" className={link}>
        {credit.source}
      </a>
      {credit.contributor && (
        <>
          {" · by "}
          {credit.contributorUrl ? (
            <a href={credit.contributorUrl} target="_blank" rel="noopener noreferrer" className={link}>
              {credit.contributor}
            </a>
          ) : (
            credit.contributor
          )}
        </>
      )}
    </p>
  );
}
