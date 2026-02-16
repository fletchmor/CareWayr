import { motion } from "motion/react";
import {
  ArrowLeft,
  ClipboardList,
  Search,
  FileCheck,
  Heart,
  Shield,
  Calendar,
  CheckCircle,
  ArrowRight,
  LucideIcon,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface ConciergePageProps {
  onBack: () => void;
  onGetStarted: () => void;
}

interface ProcessStep {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
}

interface TrustItem {
  icon: LucideIcon;
  label: string;
}

// =============================================================================
// Constants
// =============================================================================

const PROCESS_STEPS: ProcessStep[] = [
  {
    icon: ClipboardList,
    title: "Discovery",
    subtitle: "Personalized Consultation",
    description:
      "We start with a one-hour consultation to understand your family's unique needs. Using our standardized assessment, we identify your priorities—location, schedule, budget, and special requirements.",
    highlights: [
      "One-on-one consultation",
      "Comprehensive needs assessment",
      "Personalized criteria development",
    ],
  },
  {
    icon: Search,
    title: "Matching",
    subtitle: "Curated Selection",
    description:
      "Based on your criteria, we identify 3-5 daycare centers that meet your needs. Each comes with a detailed portfolio including licensing history, inspection records, and our own insights.",
    highlights: [
      "3-5 hand-picked centers",
      "State licensing & inspection data",
      "Reputation insights",
    ],
  },
  {
    icon: FileCheck,
    title: "Placement",
    subtitle: "Application Support",
    description:
      "We handle the hard part. From scheduling tours to completing applications, we serve as your liaison with daycare centers to ensure a smooth process from start to finish.",
    highlights: [
      "Tour scheduling",
      "Application assistance",
      "Center liaison services",
    ],
  },
];

const TRUST_ITEMS: TrustItem[] = [
  { icon: Shield, label: "Licensed Center Data" },
  { icon: Calendar, label: "Flexible Scheduling" },
  { icon: Heart, label: "Personalized Matching" },
];

const ANIMATION_VARIANTS = {
  fadeInUp: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
  },
};

// =============================================================================
// Sub-Components
// =============================================================================

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 hover:opacity-80 transition-opacity"
      aria-label="Go to homepage"
    >
      <img
        src="/logo.png"
        alt=""
        className="h-10 w-auto rounded-lg"
        aria-hidden="true"
      />
      <span className="text-xl font-semibold">
        <span className="text-teal-600">Care</span>
        <span className="text-orange-500">fully</span>
        <span className="text-teal-600">care</span>
      </span>
    </button>
  );
}

function TrustBanner() {
  return (
    <section className="py-8 bg-white border-y border-gray-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap justify-center gap-8 text-gray-600">
          {TRUST_ITEMS.map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <item.icon className="size-5 text-teal-600" aria-hidden="true" />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

interface ProcessStepCardProps {
  step: ProcessStep;
  index: number;
}

function ProcessStepCard({ step, index }: ProcessStepCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100"
    >
      <div className="flex flex-col md:flex-row gap-6">
        <div className="shrink-0">
          <div className="bg-teal-100 w-16 h-16 rounded-2xl flex items-center justify-center">
            <step.icon className="size-8 text-teal-600" aria-hidden="true" />
          </div>
          <div className="mt-3 text-center">
            <span className="text-sm font-bold text-teal-600 bg-teal-50 px-3 py-1 rounded-full">
              Step {index + 1}
            </span>
          </div>
        </div>
        <div className="flex-1">
          <h3 className="text-2xl font-bold text-gray-900 mb-1">
            {step.title}
          </h3>
          <p className="text-teal-600 font-medium mb-3">{step.subtitle}</p>
          <p className="text-gray-600 mb-4 leading-relaxed">
            {step.description}
          </p>
          <ul className="space-y-2">
            {step.highlights.map((highlight) => (
              <li key={highlight} className="flex items-center gap-2 text-gray-700">
                <CheckCircle className="size-5 text-teal-500 shrink-0" aria-hidden="true" />
                {highlight}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.article>
  );
}

interface CTAButtonProps {
  onClick: () => void;
  variant: "primary" | "secondary";
  children: React.ReactNode;
}

function CTAButton({ onClick, variant, children }: CTAButtonProps) {
  const baseStyles = "inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-semibold text-lg transition-all";
  const variantStyles = variant === "primary"
    ? "bg-teal-600 text-white hover:bg-teal-700 hover:shadow-lg hover:shadow-teal-600/25"
    : "bg-white text-teal-600 hover:bg-teal-50 shadow-lg";

  return (
    <button type="button" onClick={onClick} className={`${baseStyles} ${variantStyles}`}>
      {children}
      <ArrowRight className="size-5" aria-hidden="true" />
    </button>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function ConciergePage({ onBack, onGetStarted }: ConciergePageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo onClick={onBack} />
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 text-teal-600 hover:text-teal-700 transition-colors"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div {...ANIMATION_VARIANTS.fadeInUp} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 bg-teal-100 text-teal-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Heart className="size-4" aria-hidden="true" />
              Concierge Service
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
              Let Us Do the <span className="text-teal-600">Hard Work</span> for You
            </h1>
            <p className="text-xl text-gray-600 mb-8 leading-relaxed max-w-2xl mx-auto">
              Finding the right childcare is overwhelming. Our concierge service handles
              everything—from finding the perfect match to completing applications—so you
              can focus on what matters most.
            </p>
            <CTAButton onClick={onGetStarted} variant="primary">
              Schedule a Consultation
            </CTAButton>
          </motion.div>
        </div>
      </section>

      <TrustBanner />

      {/* Process Steps */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our three-phase process takes you from overwhelmed to confident.
            </p>
          </motion.div>

          <div className="space-y-8">
            {PROCESS_STEPS.map((step, index) => (
              <ProcessStepCard key={step.title} step={step} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="bg-gradient-to-r from-teal-600 to-teal-700 rounded-3xl p-8 sm:p-12 text-center text-white relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')] opacity-50" />
            <div className="relative">
              <Heart className="size-12 mx-auto mb-6 text-teal-200" aria-hidden="true" />
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-xl text-teal-100 mb-8 max-w-2xl mx-auto">
                Schedule your consultation today and let us help you find the perfect
                childcare for your family.
              </p>
              <CTAButton onClick={onGetStarted} variant="secondary">
                Schedule a Consultation
              </CTAButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center text-gray-400">
            <p>&copy; {new Date().getFullYear()} Carefullycare. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
