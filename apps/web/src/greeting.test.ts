import { getGreeting } from "@hackcove/slashproduct-greetings-api";
import { expect, it } from "vitest";

it("links the domain API with its default greeting", async () => {
  const response = getGreeting(new Request("https://example.test/api/greetings"));
  expect(await response.json()).toEqual({ message: "Hello, world, from SlashProduct." });
});
