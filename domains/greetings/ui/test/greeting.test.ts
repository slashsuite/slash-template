import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { GreetingPage } from "../src/index.tsx";

it("renders the greeting", () => {
  expect(renderToStaticMarkup(createElement(GreetingPage))).toContain(
    "Hello, world, from SlashProduct.",
  );
});
