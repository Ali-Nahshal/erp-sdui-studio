import type { SduiNode } from "@/lib/schema/node";

/**
 * Pure, immutable tree helpers keyed by node.id.
 * - Never mutate the input node/children arrays.
 * - Return the original reference when nothing changed (helps React memo/skip).
 */

export function updateNodeProps(
  node: SduiNode,
  id: string,
  patch: Record<string, unknown>,
): SduiNode {
  if (node.id === id) {
    return {
      ...node,
      props: { ...(node.props as Record<string, unknown>), ...patch },
    } as SduiNode;
  }

  if (!("children" in node) || !node.children) return node;

  let changed = false;
  const children = node.children.map((child) => {
    const next = updateNodeProps(child, id, patch);
    if (next !== child) changed = true;
    return next;
  });

  return changed ? ({ ...node, children } as SduiNode) : node;
}

/**
 * Inserts `child` into the children of the container node with `parentId`.
 * If `index` is omitted, appends to the end. No-op if parent not found or not a container.
 */
export function insertChildNode(
  node: SduiNode,
  parentId: string,
  child: SduiNode,
  index?: number,
): SduiNode {
  if (node.id === parentId) {
    if (!("children" in node)) return node; // leaf node: cannot accept children
    const children = [...(node.children ?? [])];
    const at =
      index === undefined
        ? children.length
        : Math.max(0, Math.min(index, children.length));
    children.splice(at, 0, child);
    return { ...node, children } as SduiNode;
  }

  if (!("children" in node) || !node.children) return node;

  let changed = false;
  const children = node.children.map((c) => {
    const next = insertChildNode(c, parentId, child, index);
    if (next !== c) changed = true;
    return next;
  });

  return changed ? ({ ...node, children } as SduiNode) : node;
}

/**
 * Removes the node with `id` from the tree.
 * Returns `null` if the root itself was removed. Returns the original reference if not found.
 */
export function removeNode(node: SduiNode, id: string): SduiNode | null {
  if (node.id === id) return null;

  if (!("children" in node) || !node.children) return node;

  let changed = false;
  const children: SduiNode[] = [];
  for (const child of node.children) {
    if (child.id === id) {
      changed = true;
      continue; // drop
    }
    const next = removeNode(child, id);
    if (next === null) {
      changed = true;
      continue;
    }
    if (next !== child) changed = true;
    children.push(next);
  }

  return changed ? ({ ...node, children } as SduiNode) : node;
}
