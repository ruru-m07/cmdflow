"use client";

import type {
  CmdFlowFieldValue,
  CmdFlowFormFieldSnapshot,
  CmdFlowSelectOption,
} from "@cmdflow/core";
import {
  type ComponentPropsWithoutRef,
  createElement,
  type FormEvent,
  forwardRef,
  type Ref,
  useCallback,
} from "react";

import { useElementBinding } from "../bindings.js";
import { mergeProps } from "../merge-props.js";
import { type PrimitiveRender, renderPrimitive } from "../render.js";
import {
  frameFor,
  useCmdFlow,
  useCmdFlowSelector,
  useCommandContext,
  useSurface,
} from "../selectors.js";
import type { BoundProps, SurfaceProps } from "./shared.js";

const NO_OPTIONS: readonly CmdFlowSelectOption[] = [];

export const Form = forwardRef<HTMLFormElement, ComponentPropsWithoutRef<"form"> & SurfaceProps>(
  (props, forwardedRef) => {
    const { surface: requestedSurface, ...consumer } = props;
    const surface = useSurface(requestedSurface);
    const { controller } = useCommandContext();
    const selected = useCmdFlowSelector(
      (snapshot) => ({ snapshot, frame: frameFor(snapshot, surface) }),
      undefined,
      (left, right) => left.frame === right.frame,
    );
    const bind = useCallback(
      (element: HTMLFormElement) =>
        controller.bindForm(
          element,
          selected.frame?.id ? { surface, frameId: selected.frame.id } : surface,
        ),
      [controller, selected.frame?.id, surface],
    );
    const ref = useElementBinding(bind, forwardedRef);
    return createElement("form", {
      noValidate: true,
      ...mergeProps(controller.getFormProps(surface, selected.snapshot), consumer),
      ref,
    });
  },
);
Form.displayName = "Command.Form";

export interface FieldControlProps {
  readonly id: string;
  readonly name: string;
  readonly "data-cmdflow-part": "field";
  readonly type?: "text" | "password" | "email" | "number" | "checkbox";
  readonly "aria-label": string;
  readonly "aria-invalid"?: true;
  readonly "aria-describedby"?: string;
  readonly required?: boolean;
  readonly value?: string | number | readonly string[];
  readonly checked?: boolean;
  readonly onInput: (event: FormEvent<HTMLElement>) => void;
  readonly ref: (element: HTMLElement | null) => void;
}

export interface CmdFlowFieldBinding {
  /** Field snapshot for this id, when the active frame still contains it. */
  readonly field: CmdFlowFormFieldSnapshot | undefined;
  readonly type: CmdFlowFormFieldSnapshot["type"] | undefined;
  readonly value: CmdFlowFieldValue;
  readonly error: string | undefined;
  readonly options: readonly CmdFlowSelectOption[];
  readonly multiple: boolean;
  /** Props for a native input, textarea, or select. Popup widgets should use `value` and `setValue`. */
  readonly inputProps: FieldControlProps;
  readonly labelProps: { readonly htmlFor: string; readonly children: string };
  readonly errorProps: {
    readonly id: string;
    readonly "data-cmdflow-part": "field-error";
    readonly hidden: boolean;
    readonly children?: string;
  };
  readonly setValue: (value: CmdFlowFieldValue) => void;
}

type FieldElementProps = BoundProps<HTMLElement, ComponentPropsWithoutRef<"input">>;

export type FieldProps = Omit<ComponentPropsWithoutRef<"input">, "value" | "defaultValue"> &
  SurfaceProps & {
    readonly fieldId: string;
    readonly render?: PrimitiveRender<FieldElementProps>;
  };

type NamedField = SurfaceProps & { readonly fieldId: string };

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

function useFieldSource(
  fieldId: string,
  requestedSurface: SurfaceProps["surface"],
  forwardedRef?: Ref<HTMLElement>,
): CmdFlowFieldBinding & {
  readonly domProps: ReturnType<
    ReturnType<typeof useCommandContext>["controller"]["getFieldProps"]
  >;
} {
  const surface = useSurface(requestedSurface);
  const flow = useCmdFlow();
  const { controller } = useCommandContext();
  const selected = useCmdFlowSelector(
    (snapshot) => ({ snapshot, frame: frameFor(snapshot, surface) }),
    undefined,
    (left, right) => left.frame === right.frame,
  );
  const field = selected.frame ? indexFields(selected.frame.view.fields).get(fieldId) : undefined;
  const frameId = selected.frame?.id;
  const bind = useCallback(
    (element: HTMLElement) =>
      controller.bindField(fieldId, element, frameId ? { surface, frameId } : surface),
    [controller, fieldId, frameId, surface],
  );
  const ref = useElementBinding(bind, forwardedRef);
  const domProps = controller.getFieldProps(fieldId, surface, selected.snapshot);
  const error = selected.frame?.form.errors[fieldId];
  const setValue = useCallback(
    (value: CmdFlowFieldValue) => {
      if (frameId) flow.setField(fieldId, value, { surface, frameId });
    },
    [fieldId, flow, frameId, surface],
  );
  const checkbox = domProps.type === "checkbox";
  const inputProps: FieldControlProps = {
    id: domProps.id,
    name: domProps.name,
    "data-cmdflow-part": "field",
    ...(domProps.type ? { type: domProps.type } : {}),
    "aria-label": domProps["aria-label"],
    ...(domProps["aria-invalid"] ? { "aria-invalid": true as const } : {}),
    ...(domProps["aria-describedby"] ? { "aria-describedby": domProps["aria-describedby"] } : {}),
    ...(domProps.required ? { required: true } : {}),
    ...(checkbox
      ? { checked: Boolean(domProps.checked) }
      : {
          value:
            typeof domProps.value === "string" ||
            typeof domProps.value === "number" ||
            Array.isArray(domProps.value)
              ? domProps.value
              : "",
        }),
    onInput: (event) => {
      if (!event.defaultPrevented) domProps.onInput(event.nativeEvent);
    },
    ref,
  };

  return {
    field,
    type: field?.type,
    value: storedValue(selected.frame?.form.values[fieldId], field),
    error,
    options:
      field?.type === "select" || field?.type === "multi-select" ? field.options : NO_OPTIONS,
    multiple: field?.type === "multi-select",
    inputProps,
    labelProps: { htmlFor: domProps.id, children: domProps["aria-label"] },
    errorProps: {
      ...controller.getFieldErrorProps(fieldId, surface, selected.snapshot),
      hidden: !error,
      children: error,
    },
    setValue,
    domProps,
  };
}

/** Bind one form field. Render any control with `inputProps`, or a popup widget with `setValue`. */
export function useCmdFlowField(
  fieldId: string,
  options?: { readonly surface?: SurfaceProps["surface"] },
): CmdFlowFieldBinding {
  const { domProps: _domProps, ...field } = useFieldSource(fieldId, options?.surface);
  return field;
}

export function useFieldProps(
  props: Omit<FieldProps, "render">,
  forwardedRef?: Ref<HTMLElement>,
): FieldElementProps {
  const { fieldId, surface: requestedSurface, ...consumer } = props;
  const source = useFieldSource(fieldId, requestedSurface, forwardedRef);
  return {
    ...mergeProps(source.domProps, consumer),
    ref: source.inputProps.ref,
  } as FieldElementProps;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>((props, ref) => {
  const { render, ...consumer } = props;
  return renderPrimitive("input", useFieldProps(consumer, ref as Ref<HTMLElement>), render);
});
Field.displayName = "Command.Field";

export const FieldLabel = forwardRef<
  HTMLLabelElement,
  ComponentPropsWithoutRef<"label"> & NamedField
>((props, ref) => {
  const { fieldId, surface, children, ...consumer } = props;
  const field = useCmdFlowField(fieldId, { surface });
  return createElement(
    "label",
    { ...consumer, htmlFor: field.labelProps.htmlFor, ref },
    children ?? field.labelProps.children,
  );
});
FieldLabel.displayName = "Command.FieldLabel";

export const FieldError = forwardRef<
  HTMLParagraphElement,
  ComponentPropsWithoutRef<"p"> & NamedField
>((props, ref) => {
  const { fieldId, surface, children, ...consumer } = props;
  const field = useCmdFlowField(fieldId, { surface });
  return createElement(
    "p",
    {
      ...mergeProps(field.errorProps, consumer),
      ref,
      hidden: !field.error,
    },
    children ?? field.error,
  );
});
FieldError.displayName = "Command.FieldError";
