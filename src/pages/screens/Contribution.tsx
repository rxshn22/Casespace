import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { AddTeammate, ContributionRow, RoleLine, ShareMeter, TeammateModal } from "../../components/content/Team";
import { Button } from "../../components/ui/Button";
import { PersonChip } from "../../components/ui/Chips";
import { projectPath } from "../../app/paths";
import { DEFAULT_CONTRIBUTION_PARTS } from "../../data/integrations";
import { useProject, useStore } from "../../store/AppStore";
import type { ContributionPart, Ownership } from "../../data/types";

/*
  Contribution (664:6926) and Add teammate (711:7386) | Project Shell, Contribution highlighted
  Content: "Who did what?" H2 grey-200, "Tag each part | Your case study will focus on what's yours and credit the rest" Body L grey-400
  Person chips: You, each teammate, + Add teammate (opens the Teammate Modal, adding someone adds a chip)
  Rows in a grey-700 bordered list, radius 10: part + owner + Mine | Shared | Teammate's
  Right rail (panel beside the content): Summary with Share Meters (live), Your role line, Edit line (Accent),
  Continue to case study (Primary, full width, bottom)
  The parts start from the usual design process (product config) and the user adds their own | everything saves as it changes
*/

const SEGMENT_TO_STORE: Record<string, Ownership> = { Mine: "Mine", Shared: "Shared", "Teammate’s": "Teammate’s" };

/** "I led A and B, and shared C" built from the tags | the user can rewrite it */
function roleLineFor(parts: ContributionPart[], teamSize: number) {
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const lower = (xs: ContributionPart[]) => xs.map((p) => p.part.charAt(0).toLowerCase() + p.part.slice(1));
  const mine = lower(parts.filter((p) => p.owner === "Mine"));
  const shared = lower(parts.filter((p) => p.owner === "Shared"));
  const bits = [mine.length ? `I led ${list(mine)}` : "", shared.length ? `${mine.length ? "and " : "I "}shared ${list(shared)}` : ""].filter(Boolean);
  const team = teamSize > 1 ? `Team of ${teamSize} | ` : "";
  return bits.length ? `${team}${bits.join(", ")}` : `${team}Tag the parts you worked on to write this line`;
}

export default function Contribution() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const project = useProject(id);
  const { state, dispatch } = useStore();
  const [adding, setAdding] = useState(false);
  const [pendingPart, setPendingPart] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [newPart, setNewPart] = useState("");

  const stored = state.contributions[id];
  const teammates = state.teammates[id] ?? [];
  const savedLine = state.roleLines[id];

  /* first visit: the usual parts, all yours on a solo project, shared on a team one */
  useEffect(() => {
    if (!project || stored) return;
    const owner: Ownership = project.kind === "Team" ? "Shared" : "Mine";
    dispatch({ type: "contribution/setParts", projectId: id, parts: DEFAULT_CONTRIBUTION_PARTS.map((part) => ({ part, owner })) });
  }, [project, stored, id, dispatch]);

  const parts = useMemo(() => stored ?? [], [stored]);
  const counts = {
    mine: parts.filter((p) => p.owner === "Mine").length,
    shared: parts.filter((p) => p.owner === "Shared").length,
    theirs: parts.filter((p) => p.owner === "Teammate’s").length,
  };
  const total = Math.max(1, parts.length);
  const generated = roleLineFor(parts, teammates.length + 1);
  const line = savedLine?.trim() ? savedLine : generated;

  if (!project) return null;

  const setOwner = (part: string, owner: Ownership, teammate?: string) => {
    if (owner === "Teammate’s" && !teammate && !teammates.length) {
      // no one to credit yet: add them first, then the part goes to them
      setPendingPart(part);
      setAdding(true);
      return;
    }
    const current = parts.find((p) => p.part === part);
    dispatch({ type: "contribution/set", projectId: id, part, owner, teammate: owner === "Mine" ? undefined : (teammate ?? current?.teammate ?? (owner === "Teammate’s" ? teammates[0]?.name : undefined)) });
  };

  const addPart = () => {
    const name = newPart.trim();
    if (!name || parts.some((p) => p.part.toLowerCase() === name.toLowerCase())) return;
    dispatch({ type: "contribution/setParts", projectId: id, parts: [...parts, { part: name, owner: "Mine" }] });
    setNewPart("");
  };

  const plural = (n: number) => `${n} ${n === 1 ? "part" : "parts"}`;

  return (
    <div className="-m-10 flex h-[calc(100vh-8px)] min-h-0">
      <div className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto px-8 pb-8 pt-9">
        <div className="flex flex-col gap-1">
          <h1 className="text-h2 text-grey-200">Who did what?</h1>
          <p className="text-body-l text-grey-400">Tag each part | Your case study will focus on what’s yours and credit the rest</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <PersonChip name="You" />
          {teammates.map((t) => (
            <PersonChip key={t.name} name={t.name} />
          ))}
          <AddTeammate onClick={() => setAdding(true)} />
        </div>

        <div className="flex max-w-[860px] flex-col overflow-hidden rounded-field border border-grey-700">
          {parts.map((p, i) => (
            <ContributionRow
              key={p.part}
              part={p.part}
              value={p.owner}
              owner={p.owner === "Teammate’s" ? p.teammate : undefined}
              ownerSlot={
                p.owner === "Teammate’s" && teammates.length > 1 ? (
                  <select
                    aria-label={`Who did ${p.part}`}
                    value={p.teammate ?? teammates[0].name}
                    onChange={(e) => setOwner(p.part, "Teammate’s", e.target.value)}
                    className="cursor-pointer rounded-chip bg-transparent px-1 text-label-s text-grey-000/60 outline-none hover:text-grey-000"
                  >
                    {teammates.map((t) => (
                      <option key={t.name} value={t.name} className="bg-grey-900 text-grey-000">
                        {t.name}
                      </option>
                    ))}
                  </select>
                ) : undefined
              }
              onChange={(v) => setOwner(p.part, SEGMENT_TO_STORE[v])}
              className={i === parts.length - 1 ? "w-full border-b-0" : "w-full"}
            />
          ))}
          <form
            className="flex items-center gap-2 border-t border-grey-700 py-1.5 pl-4 pr-3"
            onSubmit={(e) => {
              e.preventDefault();
              addPart();
            }}
          >
            <Plus size={14} className="shrink-0 text-grey-500" />
            <input
              aria-label="Add a part"
              value={newPart}
              onChange={(e) => setNewPart(e.target.value)}
              placeholder="Add a part, for example Journey map"
              className="min-w-0 flex-1 bg-transparent py-1.5 text-label-m text-grey-000 outline-none placeholder:text-grey-500"
            />
            {newPart.trim() && (
              <Button variant="quiet" type="submit">
                Add part
              </Button>
            )}
          </form>
        </div>
      </div>

      <aside className="flex w-[300px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-grey-800 px-5 pb-6 pt-8">
        <h2 className="text-label-s text-grey-400">Summary</h2>
        <ShareMeter className="w-full" label="Mine" value={plural(counts.mine)} share={counts.mine / total} />
        <ShareMeter className="w-full" label="Shared" value={plural(counts.shared)} share={counts.shared / total} />
        <ShareMeter className="w-full" label="Teammates’" value={plural(counts.theirs)} share={counts.theirs / total} />

        <h2 className="mt-1 text-label-s text-grey-400">Your role line</h2>
        {editing ? (
          <textarea
            autoFocus
            aria-label="Your role line"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={4}
            className="w-full resize-y rounded-field border border-grey-600 bg-grey-900 p-3.5 text-body-s text-grey-000 outline-none"
          />
        ) : (
          <RoleLine className="w-full">{line}</RoleLine>
        )}
        <div className="flex flex-wrap gap-2">
          {editing ? (
            <>
              <Button
                variant="primary"
                onClick={() => {
                  const next = draft.trim().replace(/\.\s*$/, "");
                  if (next) dispatch({ type: "roleLine/set", projectId: id, line: next });
                  setEditing(false);
                }}
              >
                Save line
              </Button>
              <Button variant="quiet" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="accent"
                onClick={() => {
                  setDraft(line);
                  setEditing(true);
                }}
              >
                Edit line
              </Button>
              {savedLine?.trim() && savedLine !== generated && (
                <Button
                  variant="text"
                  onClick={() => dispatch({ type: "roleLine/set", projectId: id, line: "" })}
                >
                  Match my tags
                </Button>
              )}
            </>
          )}
        </div>

        <Button variant="primary" className="mt-auto w-full" onClick={() => navigate(projectPath(id, "case-study"))}>
          Continue to case study
        </Button>
      </aside>

      <TeammateModal
        open={adding}
        onClose={() => {
          setAdding(false);
          setPendingPart(null);
        }}
        onAdd={(t) => {
          dispatch({ type: "teammate/add", projectId: id, teammate: { name: t.name, work: t.work || undefined, email: t.email || undefined } });
          if (pendingPart) dispatch({ type: "contribution/set", projectId: id, part: pendingPart, owner: "Teammate’s", teammate: t.name });
          setPendingPart(null);
          setAdding(false);
        }}
      />
    </div>
  );
}
