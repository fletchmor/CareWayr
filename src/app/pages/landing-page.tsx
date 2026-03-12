import { useState } from "react";
import { motion } from "motion/react";
import {
  MapPin,
  Heart,
  ArrowRight,
  Building2,
  SlidersHorizontal,
  Calendar,
  ShieldCheck,
  Newspaper,
  X,
  LucideIcon,
} from "lucide-react";

// =============================================================================
// Types
// =============================================================================

interface LandingPageProps {
  onGetStarted: () => void;
  onAbout: () => void;
  onEmployerBenefits?: () => void;
  onTrust?: () => void;
  onConcierge?: () => void;
}

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: () => void;
  actionLabel?: string;
  color: {
    iconBg: string;
    iconText: string;
    hoverBg: string;
    actionText: string;
  };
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
    description: "Search by home, workplace, or commute route — we'll show every licensed center nearby.",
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

const getFeatures = (
  onLocate?: () => void,
  onConcierge?: () => void,
  onTrust?: () => void,
  onEmployerBenefits?: () => void,
): Feature[] => [
  {
    icon: MapPin,
    title: "Locate!",
    description: "Find licensed childcare centers near your home, your workplace, or anywhere along your commute.",
    action: onLocate,
    actionLabel: "See map legend",
    color: { iconBg: "bg-teal-100", iconText: "text-teal-600", hoverBg: "group-hover:bg-teal-600", actionText: "text-teal-600 group-hover:text-teal-700" },
  },
  {
    icon: SlidersHorizontal,
    title: "Filter!",
    description: "Search by age group, hours, price, public assistance acceptance, and inspection history.",
    color: { iconBg: "bg-blue-100", iconText: "text-blue-600", hoverBg: "group-hover:bg-blue-600", actionText: "text-blue-600 group-hover:text-blue-700" },
  },
  {
    icon: Calendar,
    title: "Schedule!",
    description: "Request tours and connect directly with childcare centers — all from one place.",
    action: onConcierge,
    actionLabel: "Go to concierge",
    color: { iconBg: "bg-orange-100", iconText: "text-orange-500", hoverBg: "group-hover:bg-orange-500", actionText: "text-orange-500 group-hover:text-orange-600" },
  },
  {
    icon: ShieldCheck,
    title: "Verify!",
    description: "Access state inspection results, violation history, and licensing status for every center.",
    color: { iconBg: "bg-green-100", iconText: "text-green-600", hoverBg: "group-hover:bg-green-600", actionText: "text-green-600 group-hover:text-green-700" },
  },
  {
    icon: Newspaper,
    title: "Trust!",
    description: "Stay informed with publicly available news and incident reports — so you can choose with confidence.",
    action: onTrust,
    actionLabel: "Search news",
    color: { iconBg: "bg-violet-100", iconText: "text-violet-600", hoverBg: "group-hover:bg-violet-600", actionText: "text-violet-600 group-hover:text-violet-700" },
  },
  {
    icon: Building2,
    title: "Benefit!",
    description: "See if your employer offers childcare benefits — on-site daycare, backup care, stipends, and more.",
    action: onEmployerBenefits,
    actionLabel: "Search employer benefits",
    color: { iconBg: "bg-purple-100", iconText: "text-purple-500", hoverBg: "group-hover:bg-purple-600", actionText: "text-purple-500 group-hover:text-purple-600" },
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
  const { iconBg, iconText, hoverBg } = feature.color;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
    >
      <CardWrapper
        onClick={feature.action}
        className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md hover:border-gray-200 transition-all group text-left w-full h-full ${
          feature.action ? "cursor-pointer" : ""
        }`}
      >
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-colors ${iconBg} ${hoverBg}`}>
          <feature.icon
            className={`size-6 group-hover:text-white transition-colors ${iconText}`}
            aria-hidden="true"
          />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
        <p className="text-gray-600">{feature.description}</p>
        {feature.action && feature.actionLabel && (
          <span className={`inline-flex items-center gap-1 mt-3 text-sm font-medium transition-colors ${feature.color.actionText}`}>
            {feature.actionLabel} <ArrowRight className="size-4" aria-hidden="true" />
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
// Locate Info Modal
// =============================================================================

// Renders one of the actual map pin SVGs used in the live map
function PinSvg({
  bgColor,
  borderColor,
  iconPaths,
  iconStroke,
  iconFill = "none",
  scale = 1,
}: {
  bgColor: string;
  borderColor: string;
  iconPaths: string;
  iconStroke: string;
  iconFill?: string;
  scale?: number;
}) {
  const w = Math.round(30 * scale);
  const h = Math.round(42 * scale);
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 30 42"
      style={{ filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.25))", flexShrink: 0 }}
    >
      <path
        d="M15,1 C7.3,1 1,7.3 1,15 C1,24 15,41 15,41 C15,41 29,24 29,15 C29,7.3 22.7,1 15,1 Z"
        fill={bgColor}
        stroke={borderColor}
        strokeWidth="2"
      />
      <svg
        x="3"
        y="3"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill={iconFill}
        stroke={iconStroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: iconPaths }}
      />
    </svg>
  );
}

const BABY_PATHS = `
  <path d="M9 12h.01"/>
  <path d="M15 12h.01"/>
  <path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/>
  <path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>
`;
const STAR_PATHS = `<polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>`;
const CHECK_PATHS = `<polyline points="20,6 9,17 4,12"/>`;
const BUILDING_PATHS = `
  <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
  <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
  <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
  <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
`;

const LEGEND_ITEMS = [
  {
    pin: <PinSvg bgColor="#0d9488" borderColor="#065f46" iconPaths={STAR_PATHS} iconStroke="white" iconFill="white" scale={1.1} />,
    label: "Your Location",
    desc: "The address, city, or workplace you searched from. You can search from multiple locations at once.",
  },
  {
    pin: <PinSvg bgColor="white" borderColor="#0d9488" iconPaths={BABY_PATHS} iconStroke="#0d9488" />,
    label: "Licensed Daycare Center",
    desc: "State-licensed childcare facilities within your search radius. Click any pin to see details, hours, capacity, and inspection history.",
  },
  {
    pin: <PinSvg bgColor="white" borderColor="#0d9488" iconPaths={BABY_PATHS} iconStroke="#0d9488" scale={1.3} />,
    label: "Selected Center",
    desc: "The center you've clicked on — shown larger to distinguish it while you review its details in the side panel.",
  },
  {
    pin: <PinSvg bgColor="#7c3aed" borderColor="#5b21b6" iconPaths={BUILDING_PATHS} iconStroke="white" />,
    label: "Nearby Workplace",
    desc: "Offices and employers near your search area, sourced from OpenStreetMap. Useful when searching for childcare close to work.",
  },
  {
    pin: <PinSvg bgColor="#059669" borderColor="#047857" iconPaths={CHECK_PATHS} iconStroke="white" />,
    label: "Employer with Childcare Benefits",
    desc: "Companies that offer childcare subsidies, backup care, dependent care FSA, or other family benefits.",
  },
  {
    pin: <PinSvg bgColor="#d97706" borderColor="#b45309" iconPaths={STAR_PATHS} iconStroke="white" iconFill="white" scale={1.1} />,
    label: "Employer with On-Site Daycare",
    desc: "Employers who operate a daycare directly at the workplace — a rare but highly valuable perk.",
  },
  {
    pin: (
      <svg width="32" height="32" style={{ flexShrink: 0 }}>
        <circle cx="16" cy="16" r="14" fill="#0d9488" fillOpacity="0.15" stroke="#0d9488" strokeWidth="2" />
      </svg>
    ),
    label: "Search Radius",
    desc: "The mile radius around your location(s). All licensed centers inside this circle appear as pins on the map.",
  },
];

function LocateInfoModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
              <MapPin className="size-5 text-teal-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Locate</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <p className="text-gray-600 mb-6">
            Enter your home address, workplace, or any location in California or Minnesota.
            CareWayr maps every licensed childcare center within your chosen radius —
            you can even search from two locations at once to find centers along your commute.
          </p>

          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Map Legend</h3>
          <ul className="space-y-5">
            {LEGEND_ITEMS.map((item) => (
              <li key={item.label} className="flex items-start gap-4">
                <div className="flex items-center justify-center w-10 shrink-0 pt-0.5">
                  {item.pin}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{item.label}</p>
                  <p className="text-gray-500 text-sm mt-0.5">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function LandingPage({ onGetStarted, onAbout, onEmployerBenefits, onTrust, onConcierge }: LandingPageProps) {
  const [showLocateInfo, setShowLocateInfo] = useState(false);
  const features = getFeatures(() => setShowLocateInfo(true), onConcierge, onTrust, onEmployerBenefits);

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white">
      <LocateInfoModal isOpen={showLocateInfo} onClose={() => setShowLocateInfo(false)} />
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
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
                Find Your <span className="text-teal-600"> Way </span> to the Right Childcare
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Search licensed childcare centers, close to home, close to work, access inspection records, violation history, and employer benefit matching in one place.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center justify-center gap-2 bg-teal-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-teal-700 transition-all hover:shadow-lg hover:shadow-teal-500/25"
                >
                  Find Childcare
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
                  src={`https://api.mapbox.com/styles/v1/canadawarbler/cjci7o0yb8wwi2srv9i42bfrp/static/url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4361,37.8030),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4194,37.7599),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4700,37.7631),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.3965,37.7750),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4830,37.7800),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4320,37.7502),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4459,37.7693),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4065,37.8060),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4024,37.7599),url-https%3A%2F%2Fcarewayr.vercel.app%2Fpin-daycare.svg(-122.4310,37.7248)/-122.4194,37.7749,11,0/800x500@2x?access_token=${import.meta.env.VITE_MAPBOX_TOKEN}&logo=false&attribution=false`}
                  alt="CareWayr map showing licensed childcare centers in San Jose"
                  className="w-full object-cover"
                />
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
            CareWayr provides access to quality childcare information. Everyone has access regardless of income, work schedule, or zip code.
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
              Licensed centers, inspection records, violation history, news reports and employer benefits — all in one search.
            </p>
          </motion.div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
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
              Find your Way to the Right Childcare
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Three steps. Every licensed center in our database. All the information you need.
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
