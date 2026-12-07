import type { Metadata } from "next";
import { BlueprintView } from "@/components/BlueprintView";
import { SAMPLE_BLUEPRINT, SAMPLE_SUBMISSION, SAMPLE_SUMMARY } from "@/lib/sample";

export const metadata: Metadata = { title: "Sample blueprint" };

export default function SamplePage() {
  return (
    <BlueprintView
      isSample
      firstName="Asha"
      company={SAMPLE_SUBMISSION.company}
      scope={SAMPLE_SUBMISSION}
      blueprint={SAMPLE_BLUEPRINT}
      summary={SAMPLE_SUMMARY}
    />
  );
}
