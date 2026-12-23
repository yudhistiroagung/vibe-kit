import { useId } from "react";
import type * as React from "react";
import {
  type Control,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
  useController,
} from "react-hook-form";
import { cn } from "../../lib/utils";
import { FieldError } from "./alert";
import { Input } from "./input";
import { Label } from "./label";
import { Textarea } from "./textarea";

export interface FormFieldProps {
  id?: string;
  label?: React.ReactNode;
  description?: React.ReactNode;
  descriptionId?: string;
  error?: string;
  errorId?: string;
  required?: boolean;
  className?: string;
  labelClassName?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  description,
  descriptionId,
  error,
  errorId,
  required,
  className,
  labelClassName,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <Label htmlFor={id} className={labelClassName}>
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-destructive">
              *
            </span>
          ) : null}
        </Label>
      ) : null}
      {children}
      {description ? (
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function buildDescribedBy(ids: Array<string | undefined>): string | undefined {
  const value = ids.filter(Boolean).join(" ");
  return value || undefined;
}

export interface ControlledFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  control: Control<TFieldValues>;
  name: TName;
  id?: string;
  label?: React.ReactNode;
  description?: React.ReactNode;
  required?: boolean;
  className?: string;
  labelClassName?: string;
  render: (props: {
    field: ControllerRenderProps<TFieldValues, TName>;
    fieldState: ControllerFieldState;
    id: string;
    ariaDescribedBy?: string;
    isInvalid: boolean;
  }) => React.ReactNode;
}

export function ControlledField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  control,
  name,
  id,
  label,
  description,
  required,
  className,
  labelClassName,
  render,
}: ControlledFieldProps<TFieldValues, TName>) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const descriptionId = description ? `${fieldId}-description` : undefined;

  const { field, fieldState } = useController({ control, name });
  const errorMessage = fieldState.error?.message;
  const errorId = errorMessage ? `${fieldId}-error` : undefined;
  const ariaDescribedBy = buildDescribedBy([descriptionId, errorId]);

  return (
    <FormField
      id={fieldId}
      label={label}
      description={description}
      descriptionId={descriptionId}
      error={errorMessage}
      errorId={errorId}
      required={required}
      className={className}
      labelClassName={labelClassName}
    >
      {render({
        field,
        fieldState,
        id: fieldId,
        ariaDescribedBy,
        isInvalid: Boolean(errorMessage),
      })}
    </FormField>
  );
}

export interface FormInputProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<React.ComponentProps<typeof Input>, "name" | "defaultValue" | "value"> {
  control: Control<TFieldValues>;
  name: TName;
  label?: React.ReactNode;
  description?: React.ReactNode;
  containerClassName?: string;
  labelClassName?: string;
}

export function FormInput<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  control,
  name,
  id,
  label,
  description,
  required,
  disabled,
  containerClassName,
  labelClassName,
  onChange,
  onBlur,
  "aria-describedby": ariaDescribedByProp,
  ...inputProps
}: FormInputProps<TFieldValues, TName>) {
  return (
    <ControlledField
      control={control}
      name={name}
      id={id}
      label={label}
      description={description}
      required={required}
      className={containerClassName}
      labelClassName={labelClassName}
      render={({ field, id: fieldId, ariaDescribedBy, isInvalid }) => (
        <Input
          {...inputProps}
          id={fieldId}
          name={field.name}
          ref={field.ref}
          value={field.value ?? ""}
          required={required}
          disabled={disabled || field.disabled}
          aria-invalid={isInvalid || undefined}
          aria-describedby={buildDescribedBy([ariaDescribedByProp, ariaDescribedBy])}
          onChange={(event) => {
            field.onChange(event);
            onChange?.(event);
          }}
          onBlur={(event) => {
            field.onBlur();
            onBlur?.(event);
          }}
        />
      )}
    />
  );
}

export interface FormTextareaProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<React.ComponentProps<typeof Textarea>, "name" | "defaultValue" | "value"> {
  control: Control<TFieldValues>;
  name: TName;
  label?: React.ReactNode;
  description?: React.ReactNode;
  containerClassName?: string;
  labelClassName?: string;
}

export function FormTextarea<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
  control,
  name,
  id,
  label,
  description,
  required,
  disabled,
  containerClassName,
  labelClassName,
  onChange,
  onBlur,
  "aria-describedby": ariaDescribedByProp,
  ...textareaProps
}: FormTextareaProps<TFieldValues, TName>) {
  return (
    <ControlledField
      control={control}
      name={name}
      id={id}
      label={label}
      description={description}
      required={required}
      className={containerClassName}
      labelClassName={labelClassName}
      render={({ field, id: fieldId, ariaDescribedBy, isInvalid }) => (
        <Textarea
          {...textareaProps}
          id={fieldId}
          name={field.name}
          ref={field.ref}
          value={field.value ?? ""}
          required={required}
          disabled={disabled || field.disabled}
          aria-invalid={isInvalid || undefined}
          aria-describedby={buildDescribedBy([ariaDescribedByProp, ariaDescribedBy])}
          onChange={(event) => {
            field.onChange(event);
            onChange?.(event);
          }}
          onBlur={(event) => {
            field.onBlur();
            onBlur?.(event);
          }}
        />
      )}
    />
  );
}
