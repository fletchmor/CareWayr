import { motion } from "motion/react";
import {
  Search,
  Clock,
  MapPin,
  Heart,
  ArrowRight,
  Sparkles,
  Building2,
  LucideIcon,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface LandingPageProps {
  onGetStarted: () => void;
  onAbout: () => void;
  onEmployerBenefits?: () => void;
}

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: () => void;
}

interface HowItWorksStep {
  step: string;
  title: string;
  description: string;
}

// =============================================================================
// Constants
// =============================================================================

const ANIMATION_VARIANTS = {
  fadeInUp: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
  },
  fadeInScale: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
  },
};

const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    step: "1",
    title: "Enter Your Location",
    description: "Tell us where you live or work to find nearby options.",
  },
  {
    step: "2",
    title: "Set Your Preferences",
    description: "Filter by age, budget, hours, and special programs.",
  },
  {
    step: "3",
    title: "Compare & Connect",
    description: "Review details, read reviews, and schedule visits.",
  },
];

const FOOTER_LINKS = {
  product: [
    { label: "Features", href: "#" },
    { label: "Pricing", href: "#" },
    { label: "For Daycares", href: "#" },
  ],
  company: [
    { label: "About", href: "#" },
    { label: "Blog", href: "#" },
    { label: "Careers", href: "#" },
  ],
  support: [
    { label: "Help Center", href: "#" },
    { label: "Contact", href: "#" },
    { label: "Privacy", href: "#" },
  ],
};

// =============================================================================
// Utility Functions
// =============================================================================

const getFeatures = (onEmployerBenefits?: () => void): Feature[] => [
  {
    icon: MapPin,
    title: "Neighborhood Focus",
    description: "Discover quality childcare options that suit your life.",
  },
  {
    icon: Search,
    title: "Smart Search",
    description: "Find childcares by location, price, age group, and ratings with our intelligent filters.",
  },
  {
    icon: Clock,
    title: "Real-Time Availability",
    description: "See current openings and schedule tours directly through our platform.",
  },
  {
    icon: Building2,
    title: "Employer Benefits",
    description: "Find companies near you that offer childcare benefits like on-site daycare, backup care, and subsidies.",
    action: onEmployerBenefits,
  },
];

// =============================================================================
// Sub-Components
// =============================================================================

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.png" alt="" className="h-10 w-auto rounded-lg" aria-hidden="true" />
      <span className="text-xl font-semibold">
        <span className="text-teal-600">Care</span>
        <span className="text-orange-500">Wayr</span>
      </span>
    </div>
  );
}

interface NavLinkProps {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  icon?: LucideIcon;
}

function NavLink({ href, onClick, children, icon: Icon }: NavLinkProps) {
  const className = "text-teal-600 hover:text-teal-700 transition-colors flex items-center gap-1";

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {Icon && <Icon className="size-4" aria-hidden="true" />}
        {children}
      </button>
    );
  }

  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

interface FeatureCardProps {
  feature: Feature;
  index: number;
}

function FeatureCard({ feature, index }: FeatureCardProps) {
  const CardWrapper = feature.action ? "button" : "div";
  const isEmployerBenefits = feature.title === "Employer Benefits";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <CardWrapper
        onClick={feature.action}
        className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md hover:border-teal-100 transition-all group text-left w-full h-full ${
          feature.action ? "cursor-pointer" : ""
        }`}
      >
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:bg-teal-600 transition-colors ${
            isEmployerBenefits ? "bg-purple-100" : "bg-teal-100"
          }`}
        >
          <feature.icon
            className={`size-6 group-hover:text-white transition-colors ${
              isEmployerBenefits ? "text-purple-500" : "text-teal-600"
            }`}
            aria-hidden="true"
          />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
        <p className="text-gray-600">{feature.description}</p>
        {feature.action && (
          <span className="inline-flex items-center gap-1 mt-3 text-sm font-medium text-purple-600 group-hover:text-purple-700">
            View Companies <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        )}
      </CardWrapper>
    </motion.div>
  );
}

interface HowItWorksCardProps {
  item: HowItWorksStep;
  index: number;
  isLast: boolean;
}

function HowItWorksCard({ item, index, isLast }: HowItWorksCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.15 }}
      className="relative"
    >
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center h-full">
        <div className="bg-teal-600 text-white w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-6">
          {item.step}
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-3">{item.title}</h3>
        <p className="text-gray-600">{item.description}</p>
      </div>
      {!isLast && (
        <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
          <ArrowRight className="size-8 text-gray-300" aria-hidden="true" />
        </div>
      )}
    </motion.div>
  );
}

interface FooterLinkGroupProps {
  title: string;
  links: { label: string; href: string }[];
}

function FooterLinkGroup({ title, links }: FooterLinkGroupProps) {
  return (
    <div>
      <h4 className="font-semibold mb-4">{title}</h4>
      <ul className="space-y-2 text-gray-400">
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.href} className="hover:text-white transition-colors">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function LandingPage({ onGetStarted, onAbout, onEmployerBenefits }: LandingPageProps) {
  const features = getFeatures(onEmployerBenefits);

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo />
            <div className="hidden md:flex items-center gap-8">
              <NavLink href="#features">Features</NavLink>
              <NavLink href="#how-it-works">How It Works</NavLink>
              <NavLink onClick={onEmployerBenefits} icon={Building2}>
                Employer Benefits
              </NavLink>
              <NavLink onClick={onAbout}>About Us</NavLink>
            </div>
            <button
              type="button"
              onClick={onGetStarted}
              className="bg-teal-600 text-white px-5 py-2 rounded-full font-medium hover:bg-teal-700 transition-colors"
            >
              Find Childcare
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div {...ANIMATION_VARIANTS.fadeInUp} transition={{ duration: 0.6 }}>
              <div className="inline-flex items-center gap-2 bg-teal-600 text-white-500 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Sparkles className="size-4" aria-hidden="true" />
                Trusted by families in CA &amp; MN
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
                Find the Perfect <span className="text-teal-600">Childcare</span> for Your Little One
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Discover, compare, and connect with quality childcare centers in your neighborhood.
                Because your child deserves the best start.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center justify-center gap-2 bg-teal-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-teal-700 transition-all hover:shadow-lg hover:shadow-teal-500/25"
                >
                  Start Your Search
                  <ArrowRight className="size-5" aria-hidden="true" />
                </button>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-2 bg-white text-gray-700 px-8 py-4 rounded-xl font-semibold text-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all"
                >
                  Learn More
                </a>
              </div>
            </motion.div>
            <motion.div
              {...ANIMATION_VARIANTS.fadeInScale}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src="https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&auto=format&fit=crop&q=80"
                  alt="Happy children at daycare"
                  className="w-full aspect-[4/3] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mission Statement Section */}
      <section className="py-12 bg-teal-50 border-y border-teal-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.p
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-xl sm:text-2xl text-gray-700 text-center leading-relaxed font-medium"
          >
            CareWayr.com was born of the idea that everyone should have access to childcare,
            no matter what your economic or employment status is, where you work or where you live.
          </motion.p>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Find the Right Fit
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our platform makes it easy to discover, compare, and choose the perfect childcare
              for your family.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <FeatureCard key={feature.title} feature={feature} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-teal-50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Find Your Perfect Childcare in 3 Simple Steps
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We've simplified the process so you can focus on what matters most—your child.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS_STEPS.map((item, index) => (
              <HowItWorksCard
                key={item.step}
                item={item}
                index={index}
                isLast={index === HOW_IT_WORKS_STEPS.length - 1}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Our Mission Section */}
      <section id="mission" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex items-center justify-between mb-12"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Our Mission</h2>
            <button
              type="button"
              onClick={onAbout}
              className="text-teal-600 hover:text-teal-700 font-medium transition-colors flex items-center gap-1"
            >
              About Us <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </motion.div>
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm border border-gray-100"
          >
            <div className="prose prose-lg max-w-none text-gray-600">
              <p className="mb-6 leading-relaxed">
                The idea for CareWayr was originally conceived in 2014 after reading an
                article about a mom who, for just one day, decided to leave her daughter in a park
                to play while she worked her shift at a fast food restaurant.
              </p>
              <p className="mb-6 leading-relaxed">
                The idea that a mother couldn't have her child in reliable child care for a variety
                of reasons struck us as a painful reality for so many parents.
              </p>
              <p className="mb-6 leading-relaxed">
                We thought about the process every parent goes through to find child care, the time
                it took, the multiple site visits, the arrangements, the location, making sure
                diapers were there every week. For a parent of limited means and limited time, this
                can certainly be overwhelming.
              </p>
              <p className="text-gray-900 font-medium text-xl leading-relaxed">
                CareWayr was born to provide a resource to carefully select full care services
                for parents and children, especially those who have difficulty accessing services.
              </p>
            </div>
          </motion.div>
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
                Ready to Find Your Child's Second Home?
              </h2>
              <p className="text-xl text-teal-100 mb-8 max-w-2xl mx-auto">
                Join our community of users who have found their perfect daycare through
                CareWayr.
              </p>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center justify-center gap-2 bg-white text-teal-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-teal-50 transition-all shadow-lg"
              >
                Start Your Free Search
                <ArrowRight className="size-5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <img src="/logo.png" alt="" className="h-10 w-auto rounded-lg" aria-hidden="true" />
                <span className="text-xl font-semibold">
                  <span className="text-teal-400">Care</span>
                  <span className="text-orange-400">Wayr</span>
                </span>
              </div>
              <p className="text-gray-400">Helping families find quality childcare in California and Minnesota.</p>
            </div>
            <FooterLinkGroup title="Product" links={FOOTER_LINKS.product} />
            <FooterLinkGroup title="Company" links={FOOTER_LINKS.company} />
            <FooterLinkGroup title="Support" links={FOOTER_LINKS.support} />
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400 space-y-2">
            <p className="text-xs text-gray-500 max-w-2xl mx-auto">
              CareWayr is intended as a supplemental resource to help families explore childcare options. It is not a replacement for a parent's own due diligence.
            </p>
            <p>&copy; {new Date().getFullYear()} CareWayr. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
