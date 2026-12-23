import { createFileRoute, redirect } from "@tanstack/react-router";
import { webAuthClient } from "../lib/auth-client";
import { Notes } from "../pages/notes";

export const Route = createFileRoute("/notes")({
  beforeLoad: async () => {
    const { data } = await webAuthClient.getSession();
    if (!data?.session) {
      throw redirect({ to: "/login" });
    }
  },
  component: Notes,
});
