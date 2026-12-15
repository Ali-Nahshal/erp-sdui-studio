import { z } from "zod";

/**
 * Server-Driven UI node contract (v1).
 *
 * This is runtime gate between the database and React: no layout JSON
 * reaches a component until it has been parsed by `sduiNodeSchema`.
 */

export const nodeIdSchema = z
  .string()
  .min(1, "Node id must be a non-empty string");

/* ---------------------------------- props --------------------------------- */

export const sectionPropsSchema = z.object({
  title: z.string().optional(),
  columns: z.number().int().min(1).max(4).optional(),
});

export const statCardPropsSchema = z.object({
  label: z.string().min(1),
  value: z.union([z.string(), z.number()]),
  hint: z.string().optional(),
});

export const textInputPropsSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
});

export const selectInputPropsSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  required: z.boolean().optional(),
  options: z.array(z.string().min(1)).min(1),
});

export const submitButtonPropsSchema = z.object({
  label: z.string().min(1),
});

/* ---------------------------------- types --------------------------------- */

export type SectionProps = z.infer<typeof sectionPropsSchema>;
export type StatCardProps = z.infer<typeof statCardPropsSchema>;
export type TextInputProps = z.infer<typeof textInputPropsSchema>;
export type SelectInputProps = z.infer<typeof selectInputPropsSchema>;
export type SubmitButtonProps = z.infer<typeof submitButtonPropsSchema>;

export interface SectionNode {
  id: string;
  type: "Section";
  props: SectionProps;
  children?: SduiNode[];
}

export interface StatCardNode {
  id: string;
  type: "StatCard";
  props: StatCardProps;
}

export interface TextInputNode {
  id: string;
  type: "TextInput";
  props: TextInputProps;
}

export interface SelectInputNode {
  id: string;
  type: "SelectInput";
  props: SelectInputProps;
}

export interface SubmitButtonNode {
  id: string;
  type: "SubmitButton";
  props: SubmitButtonProps;
}

export type SduiNode =
  | SectionNode
  | StatCardNode
  | TextInputNode
  | SelectInputNode
  | SubmitButtonNode;

export type ContainerNode = SectionNode;
export type FieldNode = TextInputNode | SelectInputNode;

/* --------------------------------- schemas -------------------------------- */

export const sectionNodeSchema: z.ZodType<SectionNode> = z.object({
  id: nodeIdSchema,
  type: z.literal("Section"),
  props: sectionPropsSchema,
  children: z.array(z.lazy(() => sduiNodeSchema)).optional(),
});

export const statCardNodeSchema: z.ZodType<StatCardNode> = z.object({
  id: nodeIdSchema,
  type: z.literal("StatCard"),
  props: statCardPropsSchema,
});

export const textInputNodeSchema: z.ZodType<TextInputNode> = z.object({
  id: nodeIdSchema,
  type: z.literal("TextInput"),
  props: textInputPropsSchema,
});

export const selectInputNodeSchema: z.ZodType<SelectInputNode> = z.object({
  id: nodeIdSchema,
  type: z.literal("SelectInput"),
  props: selectInputPropsSchema,
});

export const submitButtonNodeSchema: z.ZodType<SubmitButtonNode> = z.object({
  id: nodeIdSchema,
  type: z.literal("SubmitButton"),
  props: submitButtonPropsSchema,
});

/**
 * Single entry point for the recursive tree.
 * `z.lazy` defers evaluation until the first parse, which is what allows a
 * container to reference the union that contains it.
 */
export const sduiNodeSchema: z.ZodType<SduiNode> = z.lazy(() =>
  z.union([
    sectionNodeSchema,
    statCardNodeSchema,
    textInputNodeSchema,
    selectInputNodeSchema,
    submitButtonNodeSchema,
  ]),
);
