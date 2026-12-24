import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@hackcove/ui-react";
import { GreetingPage } from "@hackcove/slashproduct-greetings-ui";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <AppShell>
      <GreetingPage />
    </AppShell>
  );
}
