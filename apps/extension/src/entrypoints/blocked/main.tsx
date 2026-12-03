import catalog from "@undoom/catalog";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@/assets/style.css";
import { ArrowLeftIcon, Brand, Countdown, Tile, UnlockIcon } from "@/components/ui";
import { parseBlockPage } from "@/lib/block";
import { PauseChallenge } from "@/components/pause";
import { send, useView } from "@/lib/client";
import { limitTimer, targetEntries, targetName } from "@/lib/format";

const { targetId, url } = parseBlockPage(location.search, location.hash);

function Blocked() {
  const [view, refresh] = useView();
  const [pausing, setPausing] = useState(false);
  if (view === null) return null;

  const target = view.config.targets.find((t) => t.id === targetId);
  const status = view.statuses[targetId];
  const entries = [...catalog, ...view.config.customEntries];
  const name = target ? targetName(target, entries) : "This site";
  const tile = target && <Tile entries={targetEntries(target, entries)} large />;

  if (target && status?.blocked && status.restUntil !== null) {
    return (
      <main className="center">
        <div className="panel">
          <Brand />
          <div className="panel-title">
            {tile}
            <h1>{name} is resting</h1>
          </div>
          <Countdown timer={limitTimer(status, target, view.now)} />
          {pausing ? (
            <PauseChallenge
              title={`Pause ${name}`}
              pausesToday={view.pausesToday}
              onPause={(durationMs) => void send({ type: "pause", targetIds: [targetId], durationMs }).then(refresh)}
            />
          ) : (
            <button className="muted inline" onClick={() => setPausing(true)}>
              <UnlockIcon />
              I need it now
            </button>
          )}
        </div>
      </main>
    );
  }
  return (
    <main className="center">
      <div className="panel">
        <Brand />
        <div className="panel-title">
          {tile}
          <h1>{name} is open again</h1>
        </div>
        {url && (
          <a className="back" href={url}>
            <ArrowLeftIcon />
            Go back to {new URL(url).hostname}
          </a>
        )}
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Blocked />);
