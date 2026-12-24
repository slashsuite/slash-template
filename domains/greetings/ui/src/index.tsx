import { ListLayout, Text } from "@slashsuite/ui-react";
import { greet } from "@slashsuite/slashproduct-greetings";

export function GreetingPage() {
  return (
    <ListLayout title="SlashProduct">
      <Text as="span">{greet("world")}</Text>
    </ListLayout>
  );
}
