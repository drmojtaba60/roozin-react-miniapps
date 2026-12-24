import { noteSchema } from "../../schemas/note";
import { useState } from "react";
import { useItems } from "../../stores";
import type { Item } from "../../types";
import { Editor, Heading, Actions } from "../../../../shared/Editor";
import { search } from "../../services";
import { Pin } from "lucide-react";
export function Notes() {
  const { items, save, remove } = useItems();
  const [q, query] = useState("");
  const [draft, set] = useState<Item>();
  const results = search(items, q);
  return (
    <div className="mini">
      <Heading
        title="یادداشت‌ها"
        label="یادداشت جدید"
        add={() =>
          set({
            id: crypto.randomUUID(),
            title: "",
            body: "",
            updated: Date.now(),
            pinned: false,
          })
        }
      />
      <input
        type="search"
        aria-label="جست‌وجوی یادداشت"
        placeholder="جست‌وجو در عنوان و متن…"
        value={q}
        onChange={(e) => query(e.target.value)}
      />
      <div className="cards">
        {results.map((i) => (
          <section key={i.id} className={i.pinned ? "pinned" : ""}>
            <div className="bar">
              <small>{new Date(i.updated).toLocaleDateString("fa-IR")}</small>
              <button
                aria-label={"سنجاق " + i.title}
                aria-pressed={i.pinned}
                onClick={() => save({ ...i, pinned: !i.pinned })}
              >
                <Pin />
              </button>
            </div>
            <h2>{i.title}</h2>
            <p className="whitespace-pre-wrap">{i.body}</p>
            <Actions
              title={i.title}
              edit={() => set(i)}
              remove={() => remove(i.id)}
            />
          </section>
        ))}
      </div>
      {!results.length && (
        <article>
          {q
            ? "یادداشتی با این عبارت پیدا نشد."
            : "اولین ایده‌تان را یادداشت کنید."}
        </article>
      )}
      {draft && (
        <Editor
          fields={["title"]}
          title="یادداشت"
          schema={noteSchema}
          draft={draft}
          change={(title) => set({ ...draft, title })}
          close={() => set(undefined)}
          save={(data) => {
            save({ ...data, updated: Date.now() });
            query("");
          }}
        >
          <label>
            متن یادداشت
            <textarea
              rows={7}
              value={draft.body}
              onChange={(e) => set({ ...draft, body: e.target.value })}
            />
          </label>
        </Editor>
      )}
    </div>
  );
}
