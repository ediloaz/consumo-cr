import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

// `next/font` calls only work inside the Next.js compiler, not in Vitest.
vi.mock("./fonts", () => ({
  spaceGrotesk: { variable: "font-space-grotesk" },
  inter: { variable: "font-inter" },
}));

const { default: RootLayout } = await import("./layout");
const { default: Home } = await import("./page");

test("renders the home page inside a Costa Rican Spanish document", () => {
  render(
    <RootLayout>
      <Home />
    </RootLayout>,
    { container: document },
  );

  expect(document.documentElement.lang).toBe("es-CR");
  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "¿Cuánto te cuesta la electricidad de cada equipo?",
    }),
  ).toBeDefined();
  expect(screen.getByRole("main").id).toBe("contenido");
  expect(
    screen
      .getByRole("link", { name: "Saltar al contenido" })
      .getAttribute("href"),
  ).toBe("#contenido");
  expect(
    screen.getByRole("link", { name: "Consumo CR, inicio" }),
  ).toBeDefined();
});
