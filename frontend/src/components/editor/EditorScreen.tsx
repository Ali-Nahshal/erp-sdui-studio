"use client";

import { useState } from "react";

import { putLayout } from "@/lib/api/update-layout";
import { DynamicRenderer } from "@/lib/renderer/DynamicRenderer";
import {
  insertChildNode,
  removeNode,
  updateNodeProps,
} from "@/lib/tree/tree-utils";
import type {
  SectionNode,
  SelectInputNode,
  SduiNode,
  StatCardNode,
  SubmitButtonNode,
  TextInputNode,
} from "@/lib/schema/node";

type Props = {
  layoutId: string;
  slug: string;
  title: string;
  category: "Form" | "Dashboard";
  isPublished: boolean;
  apiBaseUrl: string;
  initialSchema: SduiNode;
};

type SaveStatus =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string; details?: string[] };

function findNode(node: SduiNode, id: string): SduiNode | null {
  if (node.id === id) return node;
  if ("children" in node && node.children) {
    for (const child of node.children) {
      const found = findNode(child, id);
      if (found) return found;
    }
  }
  return null;
}

function isContainer(node: SduiNode | null): node is SectionNode {
  return node?.type === "Section";
}

function createNode(type: SduiNode["type"]): SduiNode {
  const id = crypto.randomUUID();
  switch (type) {
    case "Section":
      return {
        id,
        type,
        props: { title: "New section", columns: 1 },
        children: [],
      };
    case "TextInput":
      return {
        id,
        type,
        props: {
          name: `field_${id.slice(0, 8)}`,
          label: "New text field",
          required: false,
          placeholder: "",
        },
      };
    case "SelectInput":
      return {
        id,
        type,
        props: {
          name: `field_${id.slice(0, 8)}`,
          label: "New select",
          required: false,
          options: ["Option 1", "Option 2"],
        },
      };
    case "StatCard":
      return { id, type, props: { label: "New stat", value: 0, hint: "" } };
    case "SubmitButton":
      return { id, type, props: { label: "Submit" } };
  }
}

const PALETTE: { type: SduiNode["type"]; label: string }[] = [
  { type: "Section", label: "+ Section" },
  { type: "TextInput", label: "+ Text input" },
  { type: "SelectInput", label: "+ Select" },
  { type: "StatCard", label: "+ Stat card" },
  { type: "SubmitButton", label: "+ Submit button" },
];

function NodeTree({
  node,
  selectedId,
  onSelect,
  depth = 0,
}: {
  node: SduiNode;
  selectedId: string | null;
  onSelect: (id: string) => void;
  depth?: number;
}) {
  const isSelected = node.id === selectedId;
  const label =
    "name" in node.props &&
    typeof (node.props as { name?: unknown }).name === "string"
      ? `${node.type} · ${(node.props as { name: string }).name}`
      : node.type;
  return (
    <div>
      <button
        type="button"
        onClick={() => onSelect(node.id)}
        className={`w-full rounded px-2 py-1 text-left text-sm ${isSelected ? "bg-zinc-900 text-white" : "text-zinc-800 hover:bg-zinc-100"}`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
      >
        {label}
      </button>
      {"children" in node && node.children?.length ? (
        <div>
          {node.children.map((child) => (
            <NodeTree
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-zinc-600">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm outline-none focus:border-zinc-900";

function PropsEditor({
  node,
  onPatch,
}: {
  node: SduiNode;
  onPatch: (patch: Record<string, unknown>) => void;
}) {
  switch (node.type) {
    case "Section": {
      const n = node as SectionNode;
      return (
        <div className="space-y-3">
          <Field label="title">
            <input
              className={inputClass}
              value={n.props.title ?? ""}
              onChange={(e) => onPatch({ title: e.target.value })}
            />
          </Field>
          <Field label="columns (1-4)">
            <input
              className={inputClass}
              type="number"
              min={1}
              max={4}
              value={n.props.columns ?? 1}
              onChange={(e) => {
                const v = Number(e.target.value);
                onPatch({
                  columns: Number.isFinite(v) ? Math.max(1, Math.min(4, v)) : 1,
                });
              }}
            />
          </Field>
        </div>
      );
    }
    case "TextInput": {
      const n = node as TextInputNode;
      return (
        <div className="space-y-3">
          <Field label="name">
            <input
              className={inputClass}
              value={n.props.name}
              onChange={(e) => onPatch({ name: e.target.value })}
            />
          </Field>
          <Field label="label">
            <input
              className={inputClass}
              value={n.props.label}
              onChange={(e) => onPatch({ label: e.target.value })}
            />
          </Field>
          <Field label="placeholder">
            <input
              className={inputClass}
              value={n.props.placeholder ?? ""}
              onChange={(e) => onPatch({ placeholder: e.target.value })}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={!!n.props.required}
              onChange={(e) => onPatch({ required: e.target.checked })}
            />
            required
          </label>
        </div>
      );
    }
    case "SelectInput": {
      const n = node as SelectInputNode;
      return (
        <div className="space-y-3">
          <Field label="name">
            <input
              className={inputClass}
              value={n.props.name}
              onChange={(e) => onPatch({ name: e.target.value })}
            />
          </Field>
          <Field label="label">
            <input
              className={inputClass}
              value={n.props.label}
              onChange={(e) => onPatch({ label: e.target.value })}
            />
          </Field>
          <Field label="options (one per line)">
            <textarea
              className={inputClass}
              rows={4}
              value={n.props.options.join("\n")}
              onChange={(e) =>
                onPatch({
                  options: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter((s) => s.length > 0),
                })
              }
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={!!n.props.required}
              onChange={(e) => onPatch({ required: e.target.checked })}
            />
            required
          </label>
        </div>
      );
    }
    case "StatCard": {
      const n = node as StatCardNode;
      return (
        <div className="space-y-3">
          <Field label="label">
            <input
              className={inputClass}
              value={n.props.label}
              onChange={(e) => onPatch({ label: e.target.value })}
            />
          </Field>
          <Field label="value">
            <input
              className={inputClass}
              value={String(n.props.value)}
              onChange={(e) => {
                const raw = e.target.value;
                const num = Number(raw);
                onPatch({
                  value:
                    raw !== "" &&
                    Number.isFinite(num) &&
                    String(num) === raw.trim()
                      ? num
                      : raw,
                });
              }}
            />
          </Field>
          <Field label="hint">
            <input
              className={inputClass}
              value={n.props.hint ?? ""}
              onChange={(e) => onPatch({ hint: e.target.value })}
            />
          </Field>
        </div>
      );
    }
    case "SubmitButton": {
      const n = node as SubmitButtonNode;
      return (
        <div className="space-y-3">
          <Field label="label">
            <input
              className={inputClass}
              value={n.props.label}
              onChange={(e) => onPatch({ label: e.target.value })}
            />
          </Field>
        </div>
      );
    }
    default:
      return (
        <p className="text-sm text-zinc-500">No editor for this node type.</p>
      );
  }
}

export function EditorScreen({
  layoutId,
  slug,
  title,
  category,
  isPublished,
  apiBaseUrl,
  initialSchema,
}: Props) {
  const [tree, setTree] = useState<SduiNode>(initialSchema);
  const [selectedId, setSelectedId] = useState<string | null>(initialSchema.id);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>({ kind: "idle" });

  const selected = selectedId ? findNode(tree, selectedId) : null;

  const onPatch = (patch: Record<string, unknown>) => {
    if (!selectedId) return;
    setTree((prev) => updateNodeProps(prev, selectedId, patch));
    setSaveStatus({ kind: "idle" });
  };

  const onAdd = (type: SduiNode["type"]) => {
    const child = createNode(type);
    setTree((prev) => {
      const selectedNode = selectedId ? findNode(prev, selectedId) : null;
      const targetId = isContainer(selectedNode) ? selectedNode.id : prev.id;
      if (!isContainer(findNode(prev, targetId))) return prev;
      return insertChildNode(prev, targetId, child);
    });
    setSelectedId(child.id);
    setSaveStatus({ kind: "idle" });
  };

  const onDelete = () => {
    if (!selectedId || selectedId === tree.id) return;
    setTree((prev) => removeNode(prev, selectedId) ?? prev);
    setSelectedId(tree.id);
    setSaveStatus({ kind: "idle" });
  };

  const onSave = async () => {
    setSaveStatus({ kind: "saving" });
    const result = await putLayout(apiBaseUrl, layoutId, {
      slug,
      title,
      category,
      isPublished,
      schema: tree,
    });
    if (!result.ok) {
      setSaveStatus({
        kind: "error",
        message: result.message,
        details: result.details,
      });
      return;
    }
    setSaveStatus({ kind: "saved" });
  };

  return (
    <main className="min-h-screen bg-zinc-50 p-4">
      <div className="mx-auto max-w-7xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-500">/editor/{slug}</p>
            <h1 className="text-xl font-semibold text-zinc-900">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            {saveStatus.kind === "saved" ? (
              <span className="text-sm text-green-700">Saved.</span>
            ) : null}
            {saveStatus.kind === "error" ? (
              <span className="text-sm text-red-700">{saveStatus.message}</span>
            ) : null}
            <button
              type="button"
              onClick={onSave}
              disabled={saveStatus.kind === "saving"}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60"
            >
              {saveStatus.kind === "saving" ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        {saveStatus.kind === "error" && saveStatus.details?.length ? (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <ul className="list-disc space-y-1 pl-5">
              {saveStatus.details.map((d) => (
                <li key={d}>
                  <code>{d}</code>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)_320px]">
          <aside className="rounded-lg border border-zinc-200 bg-white p-3">
            <h2 className="mb-2 text-sm font-semibold text-zinc-900">
              Structure
            </h2>
            <NodeTree
              node={tree}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <div className="mt-4 border-t border-zinc-200 pt-3">
              <p className="mb-2 text-xs font-medium text-zinc-600">Add node</p>
              <div className="flex flex-wrap gap-2">
                {PALETTE.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => onAdd(item.type)}
                    className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Adds into the selected Section (or root).
              </p>
            </div>
          </aside>

          <section className="rounded-lg border border-zinc-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-zinc-900">
              Preview
            </h2>
            <div className="space-y-4">
              <DynamicRenderer node={tree} />
            </div>
          </section>

          <aside className="rounded-lg border border-zinc-200 bg-white p-3">
            <h2 className="mb-2 text-sm font-semibold text-zinc-900">Props</h2>
            {selected ? (
              <div className="space-y-3">
                <p className="text-sm">
                  <span className="text-zinc-500">Type:</span>{" "}
                  <code>{selected.type}</code>
                </p>
                <p className="break-all text-xs text-zinc-500">
                  <span className="font-medium text-zinc-600">id:</span>{" "}
                  {selected.id}
                </p>
                <PropsEditor node={selected} onPatch={onPatch} />
                <div className="border-t border-zinc-200 pt-3">
                  <button
                    type="button"
                    onClick={onDelete}
                    disabled={selected.id === tree.id}
                    className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Delete node
                  </button>
                  {selected.id === tree.id ? (
                    <p className="mt-1 text-xs text-zinc-500">
                      Root node cannot be deleted.
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="text-sm text-zinc-500">Select a node.</p>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
