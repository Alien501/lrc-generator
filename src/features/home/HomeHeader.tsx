import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { AboutDialog } from "@/features/site/AboutDialog";
import { ANDROID_APP_URL } from "@/lib/seo";

export function HomeHeader() {
  return (
    <header className="mx-auto flex h-18 w-full max-w-5xl items-center gap-x-1 px-4 sm:px-6">
      <p className="mr-auto text-base font-semibold tracking-tight">LRC Generator</p>
      <LinkButton href={ANDROID_APP_URL} variant="ghost" className="hidden text-muted-foreground sm:inline-flex">
        <Icon name="download" className="size-4" />
        Android app
      </LinkButton>
      <SettingsDialog
        trigger={
          <Button variant="ghost" size="icon" title="Settings">
            <Icon name="settings" />
          </Button>
        }
      />
      <AboutDialog
        trigger={
          <Button variant="ghost" size="icon" title="About">
            <Icon name="info" />
          </Button>
        }
      />
    </header>
  );
}
