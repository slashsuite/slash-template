import { ListLayout, Text } from "@hackcove/ui-react";
import { greet } from "@hackcove/slashproduct-greetings";

export function GreetingPage() {
  return (
    <ListLayout title="SlashProduct">
      <Text as="span">{greet("world")}</Text>
    </ListLayout>
  );
}
