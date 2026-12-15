import type { SduiNode } from "@/lib/schema/node";

/** Collects field node names from a validated SDUI tree (depth-first). */
export function collectFieldNames(node: SduiNode): string[] {
  const names: string[] = [];

  const walk = (current: SduiNode) => {
    if (current.type === "TextInput" || current.type === "SelectInput") {
      names.push(current.props.name);
    }
    if ("children" in current && current.children) {
      for (const child of current.children) walk(child);
    }
  };

  walk(node);
  return names;
}
