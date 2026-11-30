import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, FileText } from "lucide-react";
import { ConnectionCard } from "../../components/content/Publish";
import { Button, Modal, SearchField, Toggle } from "../../components/ui";
import { FigmaLogo, FramerLogo, SketchLogo } from "../../components/icons/BrandIcons";
import { INTEGRATIONS } from "../../data/integrations";
import type { Connection, ConnectionId } from "../../data/types";
import { useStore } from "../../store/AppStore";

/*
  /#/connections | App Shell, Connections highlighted (Connections 1357:17009, Connect Notion 1362:17678, Disconnect 1362:18198)
  Search filters the cards | DESIGN TOOLS and FILES AND NOTES | clicking a card shows it in the right rail with its permission
  Toggles (saved as you flip them) | Connect opens Connect <name> with the permissions to choose, Continue connects it |
  Disconnect opens the confirm modal and the card goes back to Connect
  Honest status: Figma files are really read (by link, through the Casespace AI Worker). The others save the choice and the
  permissions, their direct sync is not live yet, so the rail says to upload exports meanwhile | Google Drive is hidden (PDF uploads instead)
*/

const ICONS: Partial<Record<ConnectionId, React.ReactNode>> = {
  figma: <FigmaLogo size={16} />,
  framer: <FramerLogo size={16} />,
  sketch: <SketchLogo size={16} />,
  notion: <FileText />,
  dropbox: <Box />,
};
const LIVE: ConnectionId[] = ["figma"];
const NOUN: Partial<Record<ConnectionId, string>> = { figma: "Figma files", framer: "Framer pages", sketch: "Sketch documents", notion: "Notion pages", dropbox: "Dropbox folders" };

const when = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");

export default function Connections() {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ConnectionId>("figma");
  const [connecting, setConnecting] = useState<Connection | null>(null);
  const [draft, setDraft] = useState<{ label: string; on: boolean }[]>([]);
  const [disconnecting, setDisconnecting] = useState<Connection | null>(null);

  // saved connections from before this screen existed may lack permissions: fill them from the product config
  const all = state.connections
    .filter((c) => c.id !== "google-drive")
    .map((c) => ({ ...c, permissions: c.permissions ?? INTEGRATIONS.find((i) => i.id === c.id)?.permissions ?? [] }));
  const q = query.trim().toLowerCase();
  const shown = all.filter((c) => !q || `${c.name} ${c.description}`.toLowerCase().includes(q));
  const current = all.find((c) => c.id === selected) ?? all[0];
  const name = state.user?.name ?? "you";

  const openConnect = (c: Connection) => {
    setConnecting(c);
    setDraft((c.permissions ?? []).map((p) => ({ ...p })));
  };

  const group = (g: Connection["group"]) => {
    const list = shown.filter((c) => c.group === g);
    if (!list.length) return null;
    return (
      <section className="flex flex-col gap-2.5">
        <span className="text-overline-s uppercase text-grey-000/55">{g}</span>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
          {list.map((c) => (
            <ConnectionCard
              key={c.id}
              name={c.name}
              description={c.description}
              icon={ICONS[c.id]}
              state={c.connected ? (c.id === current?.id ? "Selected" : "Connected") : "Default"}
              selected={!c.connected && c.id === current?.id}
              onSelect={() => setSelected(c.id)}
              onConnect={() => {
                setSelected(c.id);
                openConnect(c);
              }}
              className="w-full"
            />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] min-h-0">
      <div className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto px-8 pb-8 pt-8">
        <SearchField placeholder="Search connections" value={query} onChange={(e) => setQuery(e.target.value)} containerClassName="w-[320px]!" />
        <div className="flex flex-col gap-1">
          <h1 className="text-h2 text-grey-200">Connections</h1>
          <p className="text-body-l text-grey-400">Bring files in from your design tools and send case studies out | You choose what Casespace can read</p>
        </div>
        {group("Design tools")}
        {group("Files and notes")}
        {!shown.length && <p className="text-body-m text-grey-400">Nothing matches “{query.trim()}”</p>}
      </div>

      {current && (
        <aside className="flex w-[320px] shrink-0 flex-col gap-4 overflow-y-auto px-5 pb-6 pt-8">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-control bg-grey-800 text-grey-200 [&_svg]:size-4">{ICONS[current.id]}</span>
            <span className="text-label-l text-grey-000">{current.name}</span>
          </div>
          <p className="text-label-s text-grey-400">{current.connected ? `Connected as ${name} | What Casespace can do` : "Not connected | What Casespace will be able to do"}</p>
          <div className="flex flex-col gap-1">
            {current.permissions.map((p) => (
              <div key={p.label} className="flex min-h-10 items-center justify-between gap-3">
                <span className={current.connected ? "text-label-m text-grey-100" : "text-label-m text-grey-400"}>{p.label}</span>
                <Toggle
                  on={p.on}
                  label={p.label}
                  disabled={!current.connected}
                  onChange={(on) => dispatch({ type: "connection/permission", id: current.id, label: p.label, on })}
                />
              </div>
            ))}
          </div>
          {current.connected && <span className="text-label-xs text-grey-500">Connected {when(current.connectedAt)}</span>}
          <p className="rounded-control bg-grey-900 px-3 py-2.5 text-label-s text-grey-300">
            {LIVE.includes(current.id)
              ? "Paste a Figma link in a new project or Start from Figma | Share the file with Anyone with the link can view"
              : `Direct sync with ${current.name} is not live yet | Export your ${NOUN[current.id] ?? "files"} as PDF or images and upload them to a project`}
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-4">
            {current.connected ? (
              <>
                <Button variant="accent" onClick={() => navigate(current.id === "figma" ? "/start-from-figma" : "/projects/new")}>
                  Manage files
                </Button>
                <Button variant="text" className="text-red-300! hover:text-red-200!" onClick={() => setDisconnecting(current)}>
                  Disconnect
                </Button>
              </>
            ) : (
              <Button variant="primary" className="w-full" onClick={() => openConnect(current)}>
                Connect {current.name}
              </Button>
            )}
          </div>
        </aside>
      )}

      {connecting && (
        <Modal
          open
          onClose={() => setConnecting(null)}
          title={`Connect ${connecting.name}`}
          subtitle="Choose what Casespace can read | You can change this later in Connections"
          actions={
            <>
              <Button variant="danger" onClick={() => setConnecting(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  dispatch({ type: "connection/connect", id: connecting.id, permissions: draft });
                  setSelected(connecting.id);
                  setConnecting(null);
                }}
              >
                Continue to {connecting.name}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-1">
            {draft.map((p, i) => (
              <div key={p.label} className="flex min-h-10 items-center justify-between gap-3">
                <span className="text-label-m text-grey-100">{p.label}</span>
                <Toggle on={p.on} label={p.label} onChange={(on) => setDraft(draft.map((x, j) => (j === i ? { ...x, on } : x)))} />
              </div>
            ))}
          </div>
        </Modal>
      )}

      {disconnecting && (
        <Modal
          open
          onClose={() => setDisconnecting(null)}
          title={`Disconnect ${disconnecting.name}?`}
          width={420}
          actions={
            <>
              <Button variant="quiet" onClick={() => setDisconnecting(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  dispatch({ type: "connection/set", id: disconnecting.id, connected: false });
                  setDisconnecting(null);
                }}
              >
                Disconnect
              </Button>
            </>
          }
        >
          <p className="text-body-s text-grey-200">
            Casespace forgets this connection and what it could read, {disconnecting.id === "figma" ? "frames" : "files"} you already imported stay in your projects
          </p>
        </Modal>
      )}
    </div>
  );
}
