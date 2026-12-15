import { getLayoutBySlug } from "@/lib/api/layouts";
import { LayoutForm } from "@/components/LayoutForm";
import type { SduiNode } from "@/lib/schema/node";

export const instant = false;

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ViewLayoutPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await getLayoutBySlug(slug);

  if (!result.ok) {
    const title =
      result.kind === "not-found"
        ? "Layout not found"
        : result.kind === "invalid-response"
          ? "Invalid layout schema"
          : "Could not load layout";

    return (
      <main className="mx-auto max-w-3xl p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <h1 className="text-lg font-semibold text-red-900">{title}</h1>
          <p className="mt-2 text-sm text-red-800">{result.message}</p>
          {result.details?.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-red-800">
              {result.details.map((detail) => (
                <li key={detail}>
                  <code>{detail}</code>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </main>
    );
  }

  const layout = result.data;
  const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:5000";

  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="mb-6">
        <p className="text-sm text-zinc-500">{layout.category}</p>
        <h1 className="text-2xl font-semibold text-zinc-900">{layout.title}</h1>
      </div>

      <LayoutForm
        slug={layout.slug}
        apiBaseUrl={apiBaseUrl}
        schema={layout.schema as SduiNode}
      />
    </main>
  );
}
