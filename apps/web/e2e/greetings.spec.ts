import { expect, test } from "@playwright/test";

test("the web app serves the greetings API", async ({ request }) => {
  const response = await request.get("/api/greetings", { params: { name: "Ada" } });
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ message: "Hello, Ada, from SlashProduct." });
});
