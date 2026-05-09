import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface AboutPageProps {
  onBack: () => void;
}

interface TeamMember {
  name: string;
  role: string;
  bio: string;
  quote?: string;
  image: string;
}

// =============================================================================
// Constants
// =============================================================================

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Sadhana Akella-Mishra",
    role: "Founder/Co-Creator",
    bio: "Financial services executive with over 20 years of experience in a variety of C-Suite roles, managing institutional and regulatory risk across areas including Legal, Audit, Compliance, Information and IT Security. She brings years of experience working with a multitude of startup organizations as an early-stage employee and advisor.",
    quote: "I come from financial services compliance — I think about childcare data the way a regulator thinks about risk: source, verification, exposure. The problem hasn't changed in a decade, but the technology to solve it now exists.",
    image: "/sadh-photo.jpg",
  },
  {
    name: "Matthew Baker",
    role: "Co-Creator",
    bio: "Geospatial expert with over 20 years of experience enabling spatial data, analysis, and visualization across a multitude of organizations and platforms.",
    image: "/matthew-photo2.0.jpg",
  },
  {
    name: "Fletcher Morris",
    role: "Self-taught full-stack developer",
    bio: "Fletcher is a software engineer with experience across both front-end and back-end development, focused on building scalable, reliable systems. He applies strong system design principles to create software that is efficient, maintainable, and built to last.",
    image: "/fletcher-photo.PNG",
  },
  {
    name: "Shruthi Krishnaraj",
    role: "Visual Communication Design",
    bio: "Shruthi Krishnaraj is a senior Visual Communication Design student focused on graphic design, branding, and visual storytelling.",
    image: "/shruthi.jpg",
  },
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
        <span className="text-orange-500">Wayr</span>
      </span>
    </button>
  );
}

function TeamMemberCard({ member }: { member: TeamMember }) {
  return (
    <div className="flex items-start gap-6">
      <img
        src={member.image}
        alt={member.name}
        className="w-24 h-24 rounded-full object-cover shrink-0 border-2 border-teal-100"
      />
      <div>
        <p className="font-semibold text-gray-900 text-lg mb-2">
          {member.name} - {member.role}
        </p>
        <p className="text-gray-600">{member.bio}</p>
        {member.quote && (
          <p className="text-gray-600 mt-3">"{member.quote}"</p>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function AboutPage({ onBack }: AboutPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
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
              Back to Home
            </button>
          </div>
        </div>
      </nav>

      {/* Content */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
              About Us
            </h1>
            <p className="text-xl text-gray-600">
              Meet the team behind CareWayr
            </p>
          </motion.div>

          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm border border-gray-100"
          >
            <div className="space-y-8">
              {TEAM_MEMBERS.map((member) => (
                <TeamMemberCard key={member.name} member={member} />
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; {new Date().getFullYear()} CareWayr. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
