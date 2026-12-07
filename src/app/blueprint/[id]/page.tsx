import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BlueprintView } from "@/components/BlueprintView";
import { getPublicBlueprint } from "@/lib/store";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "Your project blueprint",
  robots: { index: false, follow: false },
};

async function Blueprint({ params }: Props) {
  const { id } = await params;
  const bp = await getPublicBlueprint(id);
  if (!bp) notFound();
  return (
    <BlueprintView
      id={bp.id}
      createdAt={bp.createdAt}
      firstName={bp.firstName}
      company={bp.company}
      scope={bp.scope}
      blueprint={bp.blueprint}
      summary={bp.summary}
    />
  );
}

function Skeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-5 pt-10" aria-busy="true" aria-label="Loading blueprint">
      <div className="h-8 w-56 rounded-full bg-cloud" />
      <div className="mt-6 h-14 w-3/4 rounded-2xl bg-cloud" />
      <div className="mt-4 h-20 w-full rounded-2xl bg-cloud" />
      <div className="mt-10 grid gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-3xl bg-cloud" />
        ))}
      </div>
    </div>
  );
}

export default function BlueprintPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Blueprint params={params} />
    </Suspense>
  );
}
