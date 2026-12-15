import { expect, test } from "@playwright/test";

const apiBase = "http://localhost:5000";

const customerOnboarding = {
  slug: "customer-onboarding",
  title: "Customer Onboarding",
  category: "Form",
  isPublished: true,
  schema: {
    id: "node-root-1",
    type: "Section",
    props: { title: "Customer Registration", columns: 2 },
    children: [
      {
        id: "node-field-1",
        type: "TextInput",
        props: {
          name: "companyName",
          label: "Company Name",
          required: true,
          placeholder: "Enter company name",
        },
      },
      {
        id: "node-field-2",
        type: "SelectInput",
        props: {
          name: "industry",
          label: "Industry",
          required: true,
          options: ["Retail", "Wholesale", "Manufacturing"],
        },
      },
      {
        id: "node-action-1",
        type: "SubmitButton",
        props: { label: "Register customer" },
      },
    ],
  },
};

test.beforeAll(async ({ request }) => {
  const existing = await request.get(
    `${apiBase}/api/layouts/${customerOnboarding.slug}`,
  );
  if (existing.status() === 404) {
    const created = await request.post(`${apiBase}/api/layouts`, {
      data: customerOnboarding,
    });
    expect(created.ok()).toBeTruthy();
  } else {
    expect(existing.ok()).toBeTruthy();
  }
});

test("renders and submits customer-onboarding form", async ({ page }) => {
  await page.goto("/view/customer-onboarding");

  await expect(
    page.getByRole("heading", { name: "Customer Onboarding" }),
  ).toBeVisible();

  const companyName = page.locator('input[name="companyName"]');
  const industry = page.locator('select[name="industry"]');

  await expect(companyName).toBeVisible();
  await expect(industry).toBeVisible();

  await companyName.fill("Acme Test Co");
  await industry.selectOption("Retail");
  await page.getByRole("button", { name: "Register customer" }).click();

  await expect(page.getByText("Submitted successfully.")).toBeVisible();
});
