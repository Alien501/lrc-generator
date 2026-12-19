import { Card, CardContent } from "../ui/card";
import { Icon } from "@/components/icons/Icon";
import SettingsDialog from "../Settings/SettingsDialog";
import SaveCard from "../SaveCard/SaveCard";
import { Button } from "../ui/button";
import { useNavigate } from "react-router-dom";
import { song } from "@/models";
import AboutCard from "../AboutCard/AboutCard";

export default function TopBarV2() {
    const navigate = useNavigate();
    const songName = song.baseName;

    return(
      <div className="top-bar">
        <Card className="rounded-none bg-card shadow-md h-full border-border">
          <CardContent className="flex items-center justify-between h-full">
            <div>
              <Button
                onClick={() => navigate(-1)}
                variant="secondary"
                className="rounded-sm w-5 h-5"
              >
                <Icon name="arrow-back" />
                {/* Back */}
              </Button>
            </div>
            <div className="w-40 sm:w-[80%] text-center">
              <p className="text-sm animate-marquee font-medium mask-[linear-gradient(to_right,transparent,black_15%,black_85%,transparent)] text-nowrap">
                {songName}
              </p>
            </div>
            <div className="flex items-center gap-x-1">
              <SaveCard
                trigger={
                  <Button className="rounded-sm">
                    <Icon name="download" />
                    Save
                  </Button>
                }
              />
              <SettingsDialog
                trigger={
                  <Button className="rounded-sm" variant="secondary" size="icon-lg" title="Settings">
                    <Icon name="settings" />
                  </Button>
                }
              />
              <AboutCard
                trigger={
                  <Button className="rounded-sm" variant="secondary" size="icon-lg" title="About">
                    <Icon name="info" />
                  </Button>
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    );
}