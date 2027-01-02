import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBytes } from "@/lib/bytes";
import { speechLanguages, type SpeechLanguage } from "@/lib/speech/catalog";
import { autoSync } from "@/models";

/** Every language auto-sync can listen in, downloaded ones first, with a search: there are over sixty. */
export function LanguageList({
  selected,
  onPick,
  onBack,
}: {
  selected: SpeechLanguage;
  onPick: (language: SpeechLanguage) => void;
  onBack: () => void;
}) {
  const installed = autoSync.use((s) => s.installed);
  const [query, setQuery] = useState("");
  const languages = speechLanguages(new Set(installed.keys())).filter((l) =>
    l.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const onDevice = languages.filter((l) => installed.has(l.model.file));
  const others = languages.filter((l) => !installed.has(l.model.file));

  const row = (language: SpeechLanguage, detail?: string) => (
    <button
      key={language.name}
      type="button"
      onClick={() => onPick(language)}
      className="flex min-h-12 w-full items-center gap-x-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-muted"
    >
      <span className="flex flex-1 flex-col">
        <span className={language.name === selected.name ? "font-semibold" : undefined}>{language.name}</span>
        {detail && <span className="text-[13px] text-muted-foreground">{detail}</span>}
      </span>
      {language.name === selected.name && <Icon name="check" className="size-4" />}
    </button>
  );

  return (
    <div className="flex min-h-0 flex-col gap-y-3">
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search languages"
          className="pl-9"
        />
      </div>
      <div className="-mx-3 min-h-0 flex-1 overflow-y-auto">
        {onDevice.length > 0 && <Heading>Downloaded</Heading>}
        {onDevice.map((l) => row(l))}
        {others.length > 0 && <Heading>Download</Heading>}
        {others.map((l) => {
          const along = l.model.languages.filter((name) => name !== l.name);
          return row(l, [formatBytes(l.model.size), ...(along.length ? [`with ${along.join(", ")}`] : [])].join(" · "));
        })}
        {languages.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No language matches.</p>}
      </div>
      <Button variant="secondary" size="lg" onClick={onBack}>
        Back
      </Button>
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <p className="px-3 pt-3 pb-1 text-[13px] font-semibold text-muted-foreground">{children}</p>;
}
