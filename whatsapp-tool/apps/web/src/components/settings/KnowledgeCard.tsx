// The FAQ / policy entries the assistant may answer from (delivery, returns,
// how to order, how to pay). The assistant states only what is here and in the
// store's catalogue, so this is where shop rules are kept true.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { KnowledgeEntry } from "@wat/shared";
import { createKnowledge, deleteKnowledge, listKnowledge, updateKnowledge } from "../../api/client";
import { IconInbox } from "../icons";
import { SettingsCard, reportError, type CardProps } from "./parts";

export function KnowledgeCard({ onUnauthorized }: Pick<CardProps, "onUnauthorized">) {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");

  const fail = useCallback((err: unknown) => setError(reportError(err, onUnauthorized)), [onUnauthorized]);

  const reload = useCallback(async () => {
    try {
      setEntries(await listKnowledge());
      setError(null);
    } catch (err) {
      fail(err);
    }
  }, [fail]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const startEdit = (entry: KnowledgeEntry | null) => {
    setEditingId(entry?.id ?? "new");
    setTitle(entry?.title ?? "");
    setContent(entry?.content ?? "");
    setTags(entry ? entry.tags.join(", ") : "");
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingId || title.trim() === "" || content.trim() === "") return;
    const tagList = tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    setBusy(true);
    try {
      const payload = { title: title.trim(), content: content.trim(), tags: tagList };
      if (editingId === "new") await createKnowledge(payload);
      else await updateKnowledge(editingId, payload);
      setEditingId(null);
      await reload();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (entry: KnowledgeEntry) => {
    setBusy(true);
    try {
      const updated = await updateKnowledge(entry.id, { active: !entry.active });
      setEntries((prev) => prev.map((k) => (k.id === updated.id ? updated : k)));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (entry: KnowledgeEntry) => {
    setBusy(true);
    try {
      await deleteKnowledge(entry.id);
      setEntries((prev) => prev.filter((k) => k.id !== entry.id));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsCard
      icon={IconInbox}
      title="Shop rules the bot knows"
      subtitle="Delivery, returns, how to order and pay. The bot answers only from these and your product data. Edit them to match your real policies."
    >
      {error && <p className="form-error">{error}</p>}
      {entries.map((entry) => (
        <div className="knowledge-row" key={entry.id}>
          <div className="knowledge-main">
            <strong>{entry.title}</strong>
            <span className={`pill ${entry.active ? "pill-ok" : "pill-muted"}`}>{entry.active ? "active" : "inactive"}</span>
            <p>{entry.content}</p>
            {entry.tags.length > 0 && <p className="conv-meta">Tags: {entry.tags.join(", ")}</p>}
          </div>
          <div className="toolbar">
            <button type="button" className="small-button" disabled={busy} onClick={() => startEdit(entry)}>
              Edit
            </button>
            <button type="button" className="small-button" disabled={busy} onClick={() => void toggleActive(entry)}>
              {entry.active ? "Deactivate" : "Activate"}
            </button>
            <button type="button" className="small-button" disabled={busy} onClick={() => void remove(entry)}>
              Delete
            </button>
          </div>
        </div>
      ))}
      {editingId === null ? (
        <div className="toolbar">
          <button type="button" className="small-button" onClick={() => startEdit(null)}>
            Add an entry
          </button>
        </div>
      ) : (
        <form className="knowledge-form" onSubmit={(e) => void save(e)}>
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label>
            Content (the facts the assistant may state)
            <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={3} required />
          </label>
          <label>
            Tags (comma separated keywords)
            <input value={tags} onChange={(e) => setTags(e.target.value)} />
          </label>
          <div className="toolbar">
            <button type="submit" className="primary-button" disabled={busy}>
              Save entry
            </button>
            <button type="button" className="ghost-button" onClick={() => setEditingId(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </SettingsCard>
  );
}
