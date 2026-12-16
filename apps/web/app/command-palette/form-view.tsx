"use client";

import {
  type CmdFlowFieldBinding,
  type CmdFlowViewSnapshot,
  Command,
  useCmdFlowField,
  useCmdFlowSelector,
} from "@cmdflow/react";
import { type ReactElement, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type FormField = CmdFlowViewSnapshot["fields"][number];

function nativeControlProps(
  props: CmdFlowFieldBinding["inputProps"],
): Omit<CmdFlowFieldBinding["inputProps"], "aria-label"> {
  const { "aria-label": _label, ...control } = props;
  return control;
}

function SelectOptions({ control }: { readonly control: CmdFlowFieldBinding }) {
  return control.options.map((option) => (
    <SelectItem key={option.value} value={option.value}>
      {option.label}
    </SelectItem>
  ));
}

function SelectField({
  control,
  portal,
}: {
  readonly control: CmdFlowFieldBinding;
  readonly portal: HTMLDivElement | null;
}) {
  return (
    <Select
      id={control.inputProps.id}
      inputRef={control.inputProps.ref}
      items={control.options}
      modal={false}
      name={control.inputProps.name}
      onValueChange={(value) => control.setValue(value ?? "")}
      required={control.inputProps.required}
      value={typeof control.value === "string" ? control.value : ""}
    >
      <SelectTrigger
        aria-describedby={control.inputProps["aria-describedby"]}
        aria-invalid={control.inputProps["aria-invalid"]}
        data-cmdflow-part={control.inputProps["data-cmdflow-part"]}
      >
        <SelectValue />
      </SelectTrigger>
      {portal ? (
        <SelectPopup portalProps={{ container: portal }}>
          <SelectOptions control={control} />
        </SelectPopup>
      ) : null}
    </Select>
  );
}

function MultiSelectField({
  control,
  portal,
}: {
  readonly control: CmdFlowFieldBinding;
  readonly portal: HTMLDivElement | null;
}) {
  return (
    <Select
      id={control.inputProps.id}
      inputRef={control.inputProps.ref}
      items={control.options}
      modal={false}
      multiple
      name={control.inputProps.name}
      onValueChange={(value) => control.setValue(value)}
      required={control.inputProps.required}
      value={Array.isArray(control.value) ? control.value : []}
    >
      <SelectTrigger
        aria-describedby={control.inputProps["aria-describedby"]}
        aria-invalid={control.inputProps["aria-invalid"]}
        data-cmdflow-part={control.inputProps["data-cmdflow-part"]}
      >
        <SelectValue />
      </SelectTrigger>
      {portal ? (
        <SelectPopup portalProps={{ container: portal }}>
          <SelectOptions control={control} />
        </SelectPopup>
      ) : null}
    </Select>
  );
}

function FieldControl({
  field,
  portal,
}: {
  readonly field: FormField;
  readonly portal: HTMLDivElement | null;
}) {
  const control = useCmdFlowField(field.id);

  if (field.type === "checkbox") {
    return (
      <div className="space-y-1.5">
        <div className="flex min-h-10 touch-manipulation items-center gap-2.5 [@media(pointer:coarse)]:min-h-11">
          <Checkbox
            aria-describedby={control.inputProps["aria-describedby"]}
            aria-invalid={control.inputProps["aria-invalid"]}
            checked={control.value === true}
            data-cmdflow-part={control.inputProps["data-cmdflow-part"]}
            id={control.inputProps.id}
            name={control.inputProps.name}
            onCheckedChange={(checked) => control.setValue(checked)}
            ref={control.inputProps.ref}
            required={control.inputProps.required}
          />
          <Label htmlFor={control.labelProps.htmlFor}>{field.label}</Label>
        </div>
        <p className="font-medium text-xs leading-5 text-foreground" {...control.errorProps} />
      </div>
    );
  }

  let input: ReactElement;
  switch (field.type) {
    case "textarea":
      input = <Textarea {...nativeControlProps(control.inputProps)} />;
      break;
    case "select":
      input = <SelectField control={control} portal={portal} />;
      break;
    case "multi-select":
      input = <MultiSelectField control={control} portal={portal} />;
      break;
    default:
      input = <Input {...nativeControlProps(control.inputProps)} />;
  }

  return (
    <div className="space-y-1.5">
      <Label {...control.labelProps} />
      {input}
      <p className="font-medium text-xs leading-5 text-foreground" {...control.errorProps} />
    </div>
  );
}

export function FormView() {
  const frame = useCmdFlowSelector((snapshot) => snapshot.mainFrame);
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);

  return (
    <>
      <Command.Form className="max-h-[min(65dvh,38rem)] space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
        <header className="space-y-1.5">
          <h2 className="text-pretty text-xl font-semibold tracking-tight text-foreground">
            {frame.view.title}
          </h2>
          {frame.view.description ? (
            <p className="text-pretty text-xs leading-5 text-muted-foreground">
              {frame.view.description}
            </p>
          ) : null}
        </header>

        {frame.view.fields.map((field) => (
          <FieldControl key={field.id} field={field} portal={portal} />
        ))}
      </Command.Form>
      <div ref={setPortal} />
    </>
  );
}
