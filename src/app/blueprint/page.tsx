import type { Metadata } from "next";
import { Wizard } from "@/components/Wizard";

export const metadata: Metadata = {
  title: "Get your project blueprint",
  description: "Answer four short steps and get an instant project blueprint from Cynbit.",
};

export default function BlueprintWizardPage() {
  return <Wizard />;
}
