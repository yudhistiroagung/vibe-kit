import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { ControlledField, FormField, FormInput, FormTextarea } from './form-field';

interface SampleFormValues {
  title: string | undefined;
  body: string | null;
}

describe('FormField', () => {
  it('renders label, required asterisk, description, and error with matching ids', () => {
    render(
      <FormField
        id="email"
        label="Email"
        description="We will never share your email."
        descriptionId="email-desc"
        error="Invalid email"
        errorId="email-err"
        required
        className="mt-2"
        labelClassName="uppercase"
      >
        <input id="email" />
      </FormField>,
    );

    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute('id', 'email');
    expect(input.parentElement).toHaveClass('mt-2');

    const label = input.parentElement?.querySelector('label');
    expect(label).toHaveAttribute('for', 'email');
    expect(label).toHaveClass('uppercase');

    const asterisk = label?.querySelector('span');
    expect(asterisk).toHaveTextContent('*');
    expect(asterisk).toHaveAttribute('aria-hidden', 'true');

    const description = screen.getByText('We will never share your email.');
    expect(description).toHaveAttribute('id', 'email-desc');

    const error = screen.getByRole('alert');
    expect(error).toHaveAttribute('id', 'email-err');
    expect(error).toHaveTextContent('Invalid email');
  });

  it('omits optional label, description, and error slots when not provided', () => {
    const { container } = render(
      <FormField>
        <input aria-label="Bare input" />
      </FormField>,
    );

    expect(container.querySelector('label')).not.toBeInTheDocument();
    expect(container.querySelector('p')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('ControlledField', () => {
  function ControlledHarness({
    id,
    initialError,
  }: {
    id?: string;
    initialError?: string;
  }) {
    const { control, setError } = useForm<{ custom: string }>({
      defaultValues: { custom: '' },
    });

    return (
      <div>
        <button
          type="button"
          onClick={() => setError('custom', { type: 'manual', message: initialError })}
        >
          Trigger error
        </button>
        <ControlledField
          control={control}
          name="custom"
          id={id}
          label="Custom"
          description="Helpful hint"
          render={({ field, id: fieldId, ariaDescribedBy, isInvalid }) => (
            <input
              id={fieldId}
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              aria-describedby={ariaDescribedBy}
              aria-invalid={isInvalid}
            />
          )}
        />
      </div>
    );
  }

  it('uses explicit id and composes description and error aria-describedby ids', async () => {
    const user = userEvent.setup();
    render(<ControlledHarness id="custom-field" initialError="Required value" />);

    const input = screen.getByLabelText('Custom');
    expect(input).toHaveAttribute('id', 'custom-field');
    expect(input).toHaveAttribute('aria-describedby', 'custom-field-description');
    expect(input).toHaveAttribute('aria-invalid', 'false');

    await user.click(screen.getByRole('button', { name: 'Trigger error' }));

    expect(await screen.findByRole('alert')).toHaveAttribute('id', 'custom-field-error');
    expect(input).toHaveAttribute(
      'aria-describedby',
      'custom-field-description custom-field-error',
    );
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('auto-generates a unique id when id is omitted', () => {
    render(<ControlledHarness />);

    const input = screen.getByLabelText('Custom');
    const generatedId = input.getAttribute('id');
    expect(generatedId).toBeTruthy();
    expect(input).toHaveAttribute('aria-describedby', `${generatedId}-description`);
  });
});

describe('FormInput', () => {
  it('integrates with react-hook-form, handles undefined values, and forwards handlers', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    const onBlur = vi.fn();

    function FormHarness() {
      const { control, handleSubmit } = useForm<SampleFormValues>({
        defaultValues: { title: undefined, body: null },
      });

      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <FormInput
            control={control}
            name="title"
            id="note-title"
            label="Title"
            description="Enter a title"
            aria-describedby="external-hint"
            containerClassName="title-container"
            labelClassName="title-label"
            className="title-input"
            onChange={onChange}
            onBlur={onBlur}
          />
          <button type="submit">Submit</button>
        </form>
      );
    }

    render(<FormHarness />);

    const input = screen.getByLabelText('Title');
    expect(input).toHaveValue('');
    expect(input).toHaveClass('title-input');
    expect(input.parentElement).toHaveClass('title-container');
    expect(input.parentElement?.querySelector('label')).toHaveClass('title-label');
    expect(input).toHaveAttribute('aria-describedby', 'external-hint note-title-description');

    await user.type(input, 'Hello');
    await user.tab();
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onChange).toHaveBeenCalledTimes(5);
    expect(onBlur).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ title: 'Hello', body: null }, expect.anything());
    });
  });

  it('sets aria-invalid and merges error id into aria-describedby on validation error', async () => {
    const user = userEvent.setup();

    function ValidationHarness() {
      const { control, handleSubmit, setError } = useForm<{ email: string }>({
        defaultValues: { email: '' },
      });

      return (
        <form
          onSubmit={handleSubmit(() => {
            setError('email', { type: 'manual', message: 'Email is invalid' });
          })}
        >
          <FormInput
            control={control}
            name="email"
            id="email"
            label="Email"
            description="Work email"
            aria-describedby="ext-email"
          />
          <button type="submit">Save</button>
        </form>
      );
    }

    render(<ValidationHarness />);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    const input = screen.getByLabelText('Email');
    expect(await screen.findByRole('alert')).toHaveTextContent('Email is invalid');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'ext-email email-description email-error');
  });

  it('respects both prop-level and form-level disabled state', () => {
    function DisabledHarness() {
      const propDisabledForm = useForm<{ a: string }>({ defaultValues: { a: 'one' } });
      const formDisabledForm = useForm<{ b: string }>({
        defaultValues: { b: 'two' },
        disabled: true,
      });

      return (
        <div>
          <FormInput control={propDisabledForm.control} name="a" label="Prop disabled" disabled />
          <FormInput control={formDisabledForm.control} name="b" label="Form disabled" />
        </div>
      );
    }

    render(<DisabledHarness />);

    expect(screen.getByLabelText('Prop disabled')).toBeDisabled();
    expect(screen.getByLabelText('Form disabled')).toBeDisabled();
  });
});

describe('FormTextarea', () => {
  it('integrates with react-hook-form, handles null values, and forwards handlers', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    const onBlur = vi.fn();

    function FormHarness() {
      const { control, handleSubmit } = useForm<SampleFormValues>({
        defaultValues: { title: 'Note', body: null },
      });

      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <FormTextarea
            control={control}
            name="body"
            id="note-body"
            label="Body"
            description="Optional details"
            aria-describedby="external-body-hint"
            containerClassName="body-container"
            labelClassName="body-label"
            className="body-textarea"
            onChange={onChange}
            onBlur={onBlur}
          />
          <button type="submit">Submit</button>
        </form>
      );
    }

    render(<FormHarness />);

    const textarea = screen.getByLabelText('Body');
    expect(textarea).toHaveValue('');
    expect(textarea).toHaveClass('body-textarea');
    expect(textarea.parentElement).toHaveClass('body-container');
    expect(textarea.parentElement?.querySelector('label')).toHaveClass('body-label');
    expect(textarea).toHaveAttribute(
      'aria-describedby',
      'external-body-hint note-body-description',
    );

    await user.type(textarea, 'World');
    await user.tab();
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onChange).toHaveBeenCalledTimes(5);
    expect(onBlur).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ title: 'Note', body: 'World' }, expect.anything());
    });
  });

  it('sets aria-invalid and merges error id into aria-describedby on validation error', async () => {
    const user = userEvent.setup();

    function ValidationHarness() {
      const { control, handleSubmit, setError } = useForm<{ notes: string }>({
        defaultValues: { notes: '' },
      });

      return (
        <form
          onSubmit={handleSubmit(() => {
            setError('notes', { type: 'manual', message: 'Notes are required' });
          })}
        >
          <FormTextarea
            control={control}
            name="notes"
            id="notes"
            label="Notes"
            description="Summary"
            aria-describedby="ext-notes"
          />
          <button type="submit">Save</button>
        </form>
      );
    }

    render(<ValidationHarness />);

    await user.click(screen.getByRole('button', { name: 'Save' }));

    const textarea = screen.getByLabelText('Notes');
    expect(await screen.findByRole('alert')).toHaveTextContent('Notes are required');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-describedby', 'ext-notes notes-description notes-error');
  });

  it('respects both prop-level and form-level disabled state', () => {
    function DisabledHarness() {
      const propDisabledForm = useForm<{ a: string }>({ defaultValues: { a: 'one' } });
      const formDisabledForm = useForm<{ b: string }>({
        defaultValues: { b: 'two' },
        disabled: true,
      });

      return (
        <div>
          <FormTextarea
            control={propDisabledForm.control}
            name="a"
            label="Prop disabled"
            disabled
          />
          <FormTextarea control={formDisabledForm.control} name="b" label="Form disabled" />
        </div>
      );
    }

    render(<DisabledHarness />);

    expect(screen.getByLabelText('Prop disabled')).toBeDisabled();
    expect(screen.getByLabelText('Form disabled')).toBeDisabled();
  });
});
