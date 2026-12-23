import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { webAuthClient } from "../../lib/auth-client";
import { createQueryWrapper } from "../../test/test-utils";
import { useEmailSignIn } from "./useEmailSignIn";

vi.mock("../../lib/auth-client", () => ({
  webAuthClient: {
    signIn: {
      email: vi.fn(),
    },
  },
}));

describe("useEmailSignIn", () => {
  const signInEmailMock = vi.mocked(webAuthClient.signIn.email);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns response data when sign in succeeds", async () => {
    const payload = { user: { id: "user-1", email: "jane@example.com" } };
    signInEmailMock.mockResolvedValue({ data: payload, error: null } as never);

    const { result } = renderHook(() => useEmailSignIn(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.mutate({
        email: "jane@example.com",
        password: "password123",
      });
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(signInEmailMock).toHaveBeenCalledWith({
      email: "jane@example.com",
      password: "password123",
    });
    expect(result.current.data).toEqual(payload);
    expect(result.current.error).toBeNull();
  });

  it("throws and exposes error when auth client returns an error", async () => {
    signInEmailMock.mockResolvedValue({
      data: null,
      error: { message: "Invalid email or password" },
    } as never);

    const { result } = renderHook(() => useEmailSignIn(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.mutate({
        email: "jane@example.com",
        password: "wrong-password",
      });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe("Invalid email or password");
  });
});
