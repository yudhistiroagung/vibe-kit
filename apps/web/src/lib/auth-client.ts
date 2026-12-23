import { createAuthClient } from "better-auth/react";

const baseURL = import.meta.env.VITE_API_URL || window.location.origin;

export const webAuthClient = createAuthClient({
  baseURL,
  basePath: "/api/auth",
  fetchOptions: {
    credentials: "include",
  },
});
