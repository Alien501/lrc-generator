import { lyrics } from "@/models";
import TopBarV2 from "../TopBar/TopBarV2";
import LyricsCardV2 from "../LyricsCard/LyricsCardV2";
import MusicBarV2 from "../MusicBar/MusicBarV2";
import SyncLayout from "../Layout/syncLayout";
import { LineByLineControl } from "../SyncControls/SyncControls";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CreditLine from "../Credit/CreditLine";

export default function LineByLineV2() {
  const lines = lyrics.use((l) => l.lines);
  const activeLine = lyrics.use((l) => l.activeLine);
  const credit = lyrics.use((l) => l.credit);
  const navigate = useNavigate();

  const isEmpty = lyrics.use((l) => l.lines.length === 0);
  useEffect(() => {
    if (isEmpty) navigate("/");
  }, [isEmpty, navigate]);

  useEffect(() => lyrics.setMode('line'), []);

  return (
    <SyncLayout
      topBar={<TopBarV2 mode="line" />}
      mainContent={
        <>
          {lines.map((line, i) => (
            <LyricsCardV2
              index={i}
              isActive={activeLine == i}
              key={i}
              text={line.text}
              time={line.time}
            />
          ))}
          {credit && <CreditLine credit={credit} className="py-3 text-center" />}
          <div className="h-18"></div>
        </>
      }
      bottomBar={<MusicBarV2 control={<LineByLineControl />} />}
    />
  );
}
