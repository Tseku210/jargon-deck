import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeyHint } from "@/components/ui/key-hint";
import { progress, saveSettings } from "../store.ts";

function Field({ label, help, children }: { label: string; help: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-mono text-caption text-content-secondary uppercase">
        {label}
      </label>
      <div className="max-w-40">{children(id)}</div>
      <p className="font-sans text-caption text-content-tertiary">{help}</p>
    </div>
  );
}

export function SettingsPage() {
  const { settings } = progress();
  const [newPerDay, setNewPerDay] = useState(String(settings.newPerDay));
  const [retention, setRetention] = useState(String(Math.round(settings.desiredRetention * 100)));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    try {
      await saveSettings({ newPerDay: Number(newPerDay), desiredRetention: Number(retention) / 100 });
      setStatus({ ok: true, text: "Saved." });
    } catch (err) {
      setStatus({ ok: false, text: err instanceof Error ? err.message : String(err) });
    }
  };

  return (
    <form className="flex flex-col gap-8" onSubmit={submit}>
      <h1 className="text-title">Settings</h1>
      <Field label="New terms per day" help="Each term you write gets two cards: recall and explain.">
        {(id) => (
          <Input id={id} type="number" inputMode="numeric" min={0} max={200} step={1} required value={newPerDay} onChange={(e) => setNewPerDay(e.target.value)} />
        )}
      </Field>
      <Field label="Desired retention, %" help="The chance you still remember a card when it comes due, from 70 to 99. Higher means more reviews.">
        {(id) => (
          <Input id={id} type="number" inputMode="numeric" min={70} max={99} step={1} required value={retention} onChange={(e) => setRetention(e.target.value)} />
        )}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" aria-keyshortcuts="Enter">
          <KeyHint keys="Enter">Save</KeyHint>
        </Button>
        {status && (
          <span className={status.ok ? "text-caption text-content-secondary" : "text-caption text-danger"} role="status">
            {status.text}
          </span>
        )}
      </div>
    </form>
  );
}
