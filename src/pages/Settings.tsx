import { useState, type FormEvent } from "react";
import { progress, saveSettings } from "../store.ts";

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
    <form className="settings" onSubmit={submit}>
      <h1>Settings</h1>
      <label className="field">
        <span>New terms per day</span>
        <input type="number" inputMode="numeric" min={0} max={200} step={1} required value={newPerDay} onChange={(e) => setNewPerDay(e.target.value)} />
        <small>Each term you write gets two cards: recall and explain.</small>
      </label>
      <label className="field">
        <span>Desired retention: {retention}%</span>
        <input type="range" min={70} max={99} step={1} value={retention} onChange={(e) => setRetention(e.target.value)} />
        <small>The chance you still remember a card when it comes due. Higher means more reviews.</small>
      </label>
      <div className="actions">
        <button type="submit" className="button primary">
          Save
        </button>
        {status && (
          <span className={status.ok ? "ok" : "error"} role="status">
            {status.text}
          </span>
        )}
      </div>
    </form>
  );
}
