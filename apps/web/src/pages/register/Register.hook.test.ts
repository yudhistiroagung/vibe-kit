import { act, renderHook, waitFor } from "@testing-library/react";
import { useController } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { webAuthClient } from "../../lib/auth-client";
import { createQueryWrapper } from "../../test/test-utils";
import { useRegister } from "./Register.hook";

const navigateMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
}));

vi.mock("../../lib/auth-client", () => ({
  webAuthClient: {
    signUp: {
      email: vi.fn(),
    },
  },
}));

function useRegisterHarness() {
  const presenter = useRegister();
  const name = useController({ control: presenter.control, name: "name" });
  const email = useController({ control: presenter.control, name: "email" });
  const password = useController({ control: presenter.control, name: "password" });
  return { presenter, name, email, password };
}

describe("useRegister", () => {
  const signUpEmailMock = vi.mocked(webAuthClient.signUp.email);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits valid credentials and navigates to /notes on success", async () => {
    signUpEmailMock.mockResolvedValue({ data: { user: { id: "u1" } }, error: null } as never);

    const { result } = renderHook(() => useRegisterHarness(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.name.field.onChange("Jane Doe");
      result.current.email.field.onChange("jane@example.com");
      result.current.password.field.onChange("password123");
    });

    await act(async () => {
      await result.current.presenter.handleSubmit();
    });

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: "/notes" });
    });

    expect(signUpEmailMock).toHaveBeenCalledWith({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "password123",
    });
    expect(result.current.presenter.serverError).toBeNull();
  });

  it("exposes serverError and does not navigate when sign up fails", async () => {
    signUpEmailMock.mockResolvedValue({
      data: null,
      error: { message: "Email already exists" },
    } as never);

    const { result } = renderHook(() => useRegisterHarness(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.name.field.onChange("Jane Doe");
      result.current.email.field.onChange("jane@example.com");
      result.current.password.field.onChange("password123");
    });

    await act(async () => {
      await result.current.presenter.handleSubmit();
    });

    await waitFor(() => {
      expect(result.current.presenter.serverError).toBe("Email already exists");
    });

    expect(navigateMock).not.toHaveBeenCalled();
  });
});
