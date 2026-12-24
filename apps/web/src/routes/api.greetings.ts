import { getGreeting } from "@hackcove/slashproduct-greetings-api";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/greetings")({
  server: {
    handlers: {
      GET: ({ request }) => getGreeting(request),
    },
  },
});
