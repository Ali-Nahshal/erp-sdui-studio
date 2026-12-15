import { Section } from "@/components/erp/Section";
import { SelectInput } from "@/components/erp/SelectInput";
import { StatCard } from "@/components/erp/StatCard";
import { SubmitButton } from "@/components/erp/SubmitButton";
import { TextInput } from "@/components/erp/TextInput";
import type { SduiNode } from "@/lib/schema/node";

/**
 * Registry: node.type -> React component.
 * `satisfies` guarantees every SduiNode type has an entry (compile error if one
 * is missing). The editor palette (Milestone 4) will also read from this.
 */
export const COMPONENT_MAP = {
  Section,
  StatCard,
  TextInput,
  SelectInput,
  SubmitButton,
} as const satisfies Record<SduiNode["type"], unknown>;

export type SupportedNodeType = keyof typeof COMPONENT_MAP;
