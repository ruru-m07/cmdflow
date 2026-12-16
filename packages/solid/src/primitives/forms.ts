import type {
  CmdFlowFieldValue,
  CmdFlowFormFieldSnapshot,
  CmdFlowSelectOption,
} from "@cmdflow/core";
import { type Accessor, createMemo, type JSX, splitProps, useContext } from "solid-js";

import { createBoundProps, renderElement } from "../bindings.js";
import { SurfaceContext, useCommandContext } from "../context.js";
import type { ElementProps } from "../merge-props.js";
import { createAddress, frameFor, useCmdFlow } from "../selectors.js";
import type { SurfaceProps } from "./shared.js";

const NO_OPTIONS: readonly CmdFlowSelectOption[] = [];

function surfaceAccessor(
  requested: Accessor<SurfaceProps["surface"]>,
): Accessor<"main" | "actions"> {
  const inherited = useContext(SurfaceContext);
  return () => requested() ?? inherited;
}

export function Form(props: JSX.FormHTMLAttributes<HTMLFormElement> & SurfaceProps): JSX.Element {
  const [local, consumer] = splitProps(props, ["surface"]);
  const surface = surfaceAccessor(() => local.surface);
  const { controller, snapshot } = useCommandContext();
  const address = createAddress(surface);
  return renderElement(
    "form",
    createBoundProps<HTMLFormElement>(
      () => ({
        noValidate: true,
        ...(controller.getFormProps(surface(), snapshot()) as unknown as ElementProps),
      }),
      consumer,
      (element) => controller.bindForm(element, address()),
    ),
  );
}

export type FieldProps = JSX.InputHTMLAttributes<HTMLInputElement> &
  SurfaceProps & {
    readonly fieldId: string;
    readonly render?: (props: JSX.InputHTMLAttributes<HTMLInputElement>) => JSX.Element;
  };

export interface CmdFlowFieldBinding {
  readonly field: Accessor<CmdFlowFormFieldSnapshot | undefined>;
  readonly type: Accessor<CmdFlowFormFieldSnapshot["type"] | undefined>;
  readonly value: Accessor<CmdFlowFieldValue>;
  readonly error: Accessor<string | undefined>;
  readonly options: Accessor<readonly CmdFlowSelectOption[]>;
  readonly multiple: Accessor<boolean>;
  /** Props for a native input, textarea, or select. Popup widgets should use `value` and `setValue`. */
  readonly inputProps: JSX.InputHTMLAttributes<HTMLInputElement>;
  readonly labelProps: Accessor<{ readonly for: string; readonly children: string }>;
  readonly errorProps: Accessor<{
    readonly id: string;
    readonly "data-cmdflow-part": "field-error";
    readonly hidden: boolean;
    readonly children?: string;
  }>;
  readonly setValue: (value: CmdFlowFieldValue) => void;
}

const fieldIndexes = new WeakMap<object, ReadonlyMap<string, CmdFlowFormFieldSnapshot>>();

function indexFields(
  fields: readonly CmdFlowFormFieldSnapshot[],
): ReadonlyMap<string, CmdFlowFormFieldSnapshot> {
  const cached = fieldIndexes.get(fields);
  if (cached) return cached;
  const index = new Map(fields.map((field) => [field.id, field]));
  fieldIndexes.set(fields, index);
  return index;
}

function storedValue(
  value: CmdFlowFieldValue | undefined,
  field: CmdFlowFormFieldSnapshot | undefined,
): CmdFlowFieldValue {
  if (value !== undefined) return value;
  if (field?.type === "checkbox") return false;
  if (field?.type === "number") return 0;
  if (field?.type === "multi-select") return [];
  return "";
}

/** Bind one form field. Render any control with `inputProps`, or a popup widget with `setValue`. */
export function createCmdFlowField(
  props: SurfaceProps & { readonly fieldId: string },
): CmdFlowFieldBinding {
  const [local] = splitProps(props, ["fieldId", "surface"]);
  const surface = surfaceAccessor(() => local.surface);
  const { controller, snapshot } = useCommandContext();
  const flow = useCmdFlow();
  const address = createAddress(surface);
  const field = createMemo(() => {
    const frame = frameFor(snapshot(), surface());
    return frame ? indexFields(frame.view.fields).get(local.fieldId) : undefined;
  });
  const value = createMemo(() =>
    storedValue(frameFor(snapshot(), surface())?.form.values[local.fieldId], field()),
  );
  const error = createMemo(() => frameFor(snapshot(), surface())?.form.errors[local.fieldId]);
  const options = createMemo(() => {
    const current = field();
    return current?.type === "select" || current?.type === "multi-select"
      ? current.options
      : NO_OPTIONS;
  });
  const inputProps = createBoundProps<HTMLElement>(
    () => controller.getFieldProps(local.fieldId, surface(), snapshot()) as unknown as ElementProps,
    {},
    (element) => controller.bindField(local.fieldId, element, address()),
  ) as JSX.InputHTMLAttributes<HTMLInputElement>;

  return {
    field,
    type: () => field()?.type,
    value,
    error,
    options,
    multiple: () => field()?.type === "multi-select",
    inputProps,
    labelProps: () => {
      const dom = controller.getFieldProps(local.fieldId, surface(), snapshot());
      return { for: dom.id, children: dom["aria-label"] };
    },
    errorProps: () => {
      const message = error();
      const dom = controller.getFieldErrorProps(local.fieldId, surface(), snapshot());
      return {
        id: dom.id,
        "data-cmdflow-part": "field-error" as const,
        hidden: !message,
        children: message,
      };
    },
    setValue: (next) => {
      const resolved = address();
      if (resolved.frameId === "absent") return;
      flow.setField(local.fieldId, next, resolved);
    },
  };
}

export function createFieldProps(props: FieldProps): JSX.InputHTMLAttributes<HTMLInputElement> {
  const [local, consumer] = splitProps(props, ["surface", "fieldId", "render"]);
  const surface = surfaceAccessor(() => local.surface);
  const { controller, snapshot } = useCommandContext();
  const address = createAddress(surface);
  return createBoundProps<HTMLElement>(
    () => controller.getFieldProps(local.fieldId, surface(), snapshot()) as unknown as ElementProps,
    consumer,
    (element) => controller.bindField(local.fieldId, element, address()),
  ) as JSX.InputHTMLAttributes<HTMLInputElement>;
}

export function Field(props: FieldProps): JSX.Element {
  const fieldProps = createFieldProps(props);
  return props.render
    ? props.render(fieldProps)
    : renderElement("input", fieldProps as ElementProps);
}

type NamedField = SurfaceProps & { readonly fieldId: string };

export function FieldLabel(
  props: JSX.LabelHTMLAttributes<HTMLLabelElement> & NamedField,
): JSX.Element {
  const field = createCmdFlowField(props);
  const [, consumer] = splitProps(props, ["surface", "fieldId"]);
  return renderElement(
    "label",
    createBoundProps<HTMLLabelElement>(
      () => ({ for: field.labelProps().for, children: field.labelProps().children }),
      consumer,
    ),
  );
}

export function FieldError(
  props: JSX.HTMLAttributes<HTMLParagraphElement> & NamedField,
): JSX.Element {
  const field = createCmdFlowField(props);
  const [, consumer] = splitProps(props, ["surface", "fieldId"]);
  return renderElement(
    "p",
    createBoundProps<HTMLParagraphElement>(
      () => field.errorProps() as unknown as ElementProps,
      consumer,
    ),
  );
}
