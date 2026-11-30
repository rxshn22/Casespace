import { useState, type FormEvent, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/Button";
import { SegmentedControl } from "../ui/Segments";
import { TextField } from "../ui/Fields";
import { Modal } from "../ui/Modal";

/*
  Add Teammate (643:6913) | grey-700 fill, px 10, py 6, radius 6, Label S grey-000 at 70%
  Figma has no hover frame, hover lifts the label to full grey-000
*/
export function AddTeammate({ onClick, label = "+ Add teammate", className }: { onClick?: () => void; label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-chip bg-grey-700 px-2.5 py-1.5 text-label-s text-grey-000/70 cursor-pointer transition-colors duration-hover ease-out hover:text-grey-000",
        className,
      )}
    >
      {label}
    </button>
  );
}

/*
  Contribution Row (650:6924) | bottom border grey-700, pl 16, pr 12, py 8, 1040 wide
  Part Label M grey-000 | right: optional owner Label S grey-000 at 45% + Owner Toggle (Segmented Control), 12px gap
*/
export const OWNERSHIP = ["Mine", "Shared", "Teammate’s"] as const;
export type Ownership = (typeof OWNERSHIP)[number];

type ContributionRowProps = {
  part: string;
  owner?: string;
  /** replaces the owner label, e.g. a picker when there is more than one teammate */
  ownerSlot?: ReactNode;
  value: Ownership;
  onChange: (value: Ownership) => void;
  className?: string;
};

export function ContributionRow({ part, owner, ownerSlot, value, onChange, className }: ContributionRowProps) {
  return (
    <div className={cn("flex w-[1040px] max-w-full items-center justify-between gap-4 border-b border-grey-700 py-2 pr-3 pl-4", className)}>
      <span className="min-w-0 truncate text-label-m text-grey-000">{part}</span>
      <div className="flex shrink-0 items-center gap-3">
        {value !== "Mine" && (ownerSlot ?? (owner && <span className="text-label-s text-grey-000/45">{owner}</span>))}
        <SegmentedControl options={OWNERSHIP} value={value} onChange={onChange} label={`Who did ${part}`} />
      </div>
    </div>
  );
}

/*
  Share Meter (658:6925) | 316 wide, 8px gap
  Label S grey-000 + value Label S grey-000 at 55% | 4px grey-700 track, radius 2, secondary-400 fill
*/
type ShareMeterProps = { label: string; value: string; share: number; className?: string };

export function ShareMeter({ label, value, share, className }: ShareMeterProps) {
  const pct = Math.max(0, Math.min(1, share)) * 100;
  return (
    <div className={cn("flex w-[316px] max-w-full flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-label-s text-grey-000">{label}</span>
        <span className="text-label-s text-grey-000/55">{value}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1 w-full overflow-hidden rounded-[2px] bg-grey-700"
      >
        <div className="h-full rounded-[2px] bg-secondary-400 transition-[width] duration-state ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/*
  Role Line (662:6926) | grey-900, grey-700 border, p 14, radius 10, 316 wide, Body S grey-000
*/
export function RoleLine({ children, className }: { children: string; className?: string }) {
  return <p className={cn("w-[316px] max-w-full rounded-field border border-grey-700 bg-grey-900 p-3.5 text-body-s text-grey-000", className)}>{children}</p>;
}

/*
  Teammate Modal (709:7386) | the shared Modal with three Text Fields
  Name | What they worked on | Email (optional) | Danger Cancel + Primary Add teammate
*/
export type Teammate = { name: string; work: string; email: string };

type TeammateModalProps = { open: boolean; onClose: () => void; onAdd: (teammate: Teammate) => void };

export function TeammateModal({ open, onClose, onAdd }: TeammateModalProps) {
  return open ? <TeammateForm onClose={onClose} onAdd={onAdd} /> : null;
}

/* separate component so the fields start empty each time the modal opens */
function TeammateForm({ onClose, onAdd }: Omit<TeammateModalProps, "open">) {
  const [name, setName] = useState("");
  const [work, setWork] = useState("");
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const missingName = touched && !name.trim();
  const formId = "teammate-form";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setTouched(true);
      return;
    }
    onAdd({ name: name.trim(), work: work.trim(), email: email.trim() });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Add a teammate"
      subtitle="We’ll credit them in your case study"
      actions={
        <>
          <Button variant="danger" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId}>
            Add teammate
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="flex w-full flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <TextField
            label="Name"
            icon={false}
            placeholder="for example Priya S"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={missingName}
            containerClassName="w-full"
          />
          {missingName && <span className="text-label-xs text-red-300">Add a name so we can credit them</span>}
        </div>
        <TextField
          label="What they worked on"
          icon={false}
          placeholder="for example Visual design, usability testing"
          value={work}
          onChange={(e) => setWork(e.target.value)}
          containerClassName="w-full"
        />
        <TextField
          label="Email (optional)"
          type="email"
          icon={false}
          placeholder="We’ll send them a link to the case study"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          containerClassName="w-full"
        />
      </form>
    </Modal>
  );
}
