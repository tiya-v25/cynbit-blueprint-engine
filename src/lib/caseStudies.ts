import type { FeatureId, Industry, ServiceId } from "./catalog";

/**
 * Cynbit's published case studies (https://www.cynbit.in/case-studies),
 * tagged so the engine can show visitors relevant proof next to their
 * blueprint. Titles and slugs mirror the live site.
 */
export interface CaseStudy {
  slug: string;
  client: string;
  title: string;
  category: "Software Dev" | "Cloud Strategy" | "Digital Marketing";
  industries: Industry[];
  services: ServiceId[];
  features: FeatureId[];
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "wizhealth-ai-diagnostic",
    client: "WizHealth",
    title: "AI Diagnostic Triage: Enhancing Medical Efficiency.",
    category: "Software Dev",
    industries: ["Healthcare"],
    services: ["ai-automation", "web-app"],
    features: ["ai-assistant", "automation", "auth"],
  },
  {
    slug: "pragya-healths-remote-monitoring",
    client: "Pragya Healths",
    title: "IoT Remote Patient Monitoring for Rural Health.",
    category: "Software Dev",
    industries: ["Healthcare"],
    services: ["mobile-app", "web-app"],
    features: ["realtime", "analytics", "notifications"],
  },
  {
    slug: "wild-basil-supply-chain",
    client: "Wild basil",
    title: "Blockchain-Lite Transparency for Sustainable Food.",
    category: "Software Dev",
    industries: ["Food & hospitality", "Logistics & supply chain"],
    services: ["web-app"],
    features: ["integrations", "analytics"],
  },
  {
    slug: "sofiasa-erp-modernization",
    client: "Sofiasa",
    title: "Modernizing Legacy ERP for the Digital Era.",
    category: "Software Dev",
    industries: ["B2B / SaaS", "Logistics & supply chain"],
    services: ["web-app", "cloud"],
    features: ["admin", "integrations", "analytics", "auth"],
  },
  {
    slug: "econtentprep-adaptive-learning",
    client: "EContentPrep",
    title: "AI-Driven Adaptive Learning Pathways for EdTech.",
    category: "Software Dev",
    industries: ["EdTech"],
    services: ["ai-automation", "saas", "web-app"],
    features: ["ai-assistant", "analytics", "auth"],
  },
  {
    slug: "cloudy-tales-collaboration",
    client: "Cloudy Tales",
    title: "Real-time Collaborative Engine for Digital Storytellers.",
    category: "Cloud Strategy",
    industries: ["Media & entertainment"],
    services: ["cloud", "saas"],
    features: ["realtime", "cms"],
  },
  {
    slug: "urban-wardrobe-ar-integration",
    client: "Urban Wardrobe",
    title: "AR Virtual Try-On: Redefining the Fashion Experience.",
    category: "Software Dev",
    industries: ["Retail & e-commerce"],
    services: ["mobile-app", "web-app"],
    features: ["payments", "integrations"],
  },
  {
    slug: "evento-ticketing-scalability",
    client: "Evento",
    title: "Scaling Real-time Ticketing for Major Entertainment.",
    category: "Software Dev",
    industries: ["Media & entertainment"],
    services: ["web-app", "cloud", "saas"],
    features: ["payments", "realtime", "notifications"],
  },
  {
    slug: "marketing-addict-ai-optimization",
    client: "Marketing Addict",
    title: "AI-Powered Campaign Optimization for Global Marketing.",
    category: "Digital Marketing",
    industries: ["B2B / SaaS"],
    services: ["growth", "ai-automation"],
    features: ["analytics", "automation"],
  },
  {
    slug: "fashion-headless-commerce",
    client: "EliteVogue",
    title: "Next-Gen Headless Commerce for Global Fashion.",
    category: "Software Dev",
    industries: ["Retail & e-commerce"],
    services: ["web-app"],
    features: ["payments", "cms", "i18n", "marketplace"],
  },
  {
    slug: "retail-seo-growth",
    client: "TrendMart",
    title: "Hyper-local SEO strategy yields record organic growth for retail chain.",
    category: "Digital Marketing",
    industries: ["Retail & e-commerce"],
    services: ["growth"],
    features: ["analytics"],
  },
  {
    slug: "healthcare-cloud-migration",
    client: "CarePlus Health",
    title: "Migrating critical health data to the cloud with zero downtime.",
    category: "Cloud Strategy",
    industries: ["Healthcare"],
    services: ["cloud"],
    features: ["integrations"],
  },
  {
    slug: "fintech-payments-evolution",
    client: "GlobalPay",
    title: "Revolutionizing cross-border payments for the next billion users.",
    category: "Software Dev",
    industries: ["Fintech"],
    services: ["web-app", "mobile-app", "saas"],
    features: ["payments", "auth", "integrations"],
  },
];

export const CASE_STUDY_BASE_URL = "https://www.cynbit.in/case-studies/";
