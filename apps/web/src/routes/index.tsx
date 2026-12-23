import { createFileRoute, redirect } from "@tanstack/react-router";
import { webAuthClient } from "../lib/auth-client";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    const { data } = await webAuthClient.getSession();
    throw redirect({ to: data?.session ? "/notes" : "/login" });
  },
});
