import { Section } from "@/components/erp/Section";
import { SelectInput } from "@/components/erp/SelectInput";
import { StatCard } from "@/components/erp/StatCard";
import { SubmitButton } from "@/components/erp/SubmitButton";
import { TextInput } from "@/components/erp/TextInput";
import { sduiNodeSchema, type SduiNode } from "@/lib/schema/node";

import { COMPONENT_MAP } from "./component-map";

export type FormBinding = {
  values: Record<string, string>;
  onChange: (name: string, value: string) => void;
  disabled?: boolean;
};

type Props = {
  node: unknown;
  binding?: FormBinding;
};

function UnknownNode({ type }: { type: string }) {
  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
      Unknown node type: <code>{type}</code>
    </div>
  );
}

function InvalidNode({ message }: { message: string }) {
  return (
    <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
      Invalid node: {message}
    </div>
  );
}

function RenderNode({
  node,
  binding,
}: {
  node: SduiNode;
  binding?: FormBinding;
}) {
  switch (node.type) {
    case "Section":
      return (
        <Section {...node.props}>
          {(node.children ?? []).map((child) => (
            <DynamicRenderer key={child.id} node={child} binding={binding} />
          ))}
        </Section>
      );

    case "StatCard":
      return <StatCard {...node.props} />;

    case "TextInput":
      return (
        <TextInput
          {...node.props}
          value={binding?.values[node.props.name]}
          onChange={binding?.onChange}
          disabled={binding?.disabled}
        />
      );

    case "SelectInput":
      return (
        <SelectInput
          {...node.props}
          value={binding?.values[node.props.name]}
          onChange={binding?.onChange}
          disabled={binding?.disabled}
        />
      );

    case "SubmitButton":
      return <SubmitButton {...node.props} disabled={binding?.disabled} />;

    default: {
      // Exhaustiveness guard: adding a union member without a case becomes a
      // compile error here.
      const _exhaustive: never = node;
      return (
        <UnknownNode type={String((_exhaustive as { type: unknown }).type)} />
      );
    }
  }
}

/**
 * Validates an unknown value as an SDUI node, then renders it recursively.
 * Invalid/unknown nodes render a visible fallback instead of crashing the page.
 */
export function DynamicRenderer({ node, binding }: Props) {
  // Fast path: give a clear fallback when the type is present but unsupported.
  if (typeof node === "object" && node !== null && "type" in node) {
    const t = (node as { type?: unknown }).type;
    if (typeof t === "string" && !(t in COMPONENT_MAP)) {
      return <UnknownNode type={t} />;
    }
  }

  const parsed = sduiNodeSchema.safeParse(node);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.length ? `${first.path.join(".")}: ` : "";
    return (
      <InvalidNode
        message={`${path}${first?.message ?? "Schema validation failed."}`}
      />
    );
  }

  return <RenderNode node={parsed.data} binding={binding} />;
}
