import { useState } from "react";
import { motion } from "motion/react";
import {
  MapPin,
  Heart,
  ArrowRight,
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
  imgSrc: string;
  title: string;
  description: string;
  hoverStat: string;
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
    imgSrc: "/orange-pin.png",
    title: "Locate!",
    description: "Find licensed childcare centers near your home, your workplace, or anywhere along your commute.",
    hoverStat: "51% of Americans live in a childcare desert. CareWayr maps every licensed center — so you can see what's actually near you.",
    action: onLocate,
    actionLabel: "See map legend",
    color: { iconBg: "bg-orange-100", iconText: "text-orange-500", hoverBg: "group-hover:bg-orange-200", actionText: "text-orange-500 group-hover:text-orange-600" },
  },
  {
    imgSrc: "/hamburger.png",
    title: "Filter!",
    description: "Search by age group, hours, price, public assistance acceptance, and inspection history.",
    hoverStat: "66% of parents say it's hard to find childcare that fits their specific needs. Now you can filter for exactly what matters to you.",
    color: { iconBg: "bg-gray-100", iconText: "text-gray-700", hoverBg: "group-hover:bg-gray-200", actionText: "text-gray-700 group-hover:text-gray-800" },
  },
  {
    imgSrc: "/businesses-benefits.png",
    title: "Benefit!",
    description: "See if your employer offers childcare benefits — on-site daycare, backup care, stipends, and more.",
    hoverStat: "Most parents don't know which centers near them accept employer childcare benefits. CareWayr puts that on the map for you.",
    action: onEmployerBenefits,
    actionLabel: "Search employer benefits",
    color: { iconBg: "bg-teal-100", iconText: "text-teal-600", hoverBg: "group-hover:bg-teal-200", actionText: "text-teal-600 group-hover:text-teal-700" },
  },
  {
    imgSrc: "/orange-news.png",
    title: "Trust!",
    description: "Stay informed with publicly available news and incident reports — so you can choose with confidence.",
    hoverStat: "Not every incident makes the news. CareWayr surfaces publicly available reports so you have the full picture — not just the highlights.",
    action: onTrust,
    actionLabel: "Search news",
    color: { iconBg: "bg-orange-100", iconText: "text-orange-500", hoverBg: "group-hover:bg-orange-200", actionText: "text-orange-500 group-hover:text-orange-600" },
  },
  {
    imgSrc: "/exclaim-heart.png",
    title: "Verify!",
    description: "Access state inspection results, violation history, and licensing status for every center.",
    hoverStat: "Inspection records exist but are buried across state websites and PDFs. We pull them together in one place.",
    color: { iconBg: "bg-teal-100", iconText: "text-teal-600", hoverBg: "group-hover:bg-teal-200", actionText: "text-teal-600 group-hover:text-teal-700" },
  },
  {
    imgSrc: "/orange-phone.png",
    title: "Schedule!",
    description: "Request tours and connect directly with childcare centers — all from one place.",
    hoverStat: "Center hours overlap with work hours. CareWayr's concierge schedules tours so you don't have to choose.",
    action: onConcierge,
    actionLabel: "Go to concierge",
    color: { iconBg: "bg-orange-100", iconText: "text-orange-500", hoverBg: "group-hover:bg-orange-200", actionText: "text-orange-500 group-hover:text-orange-600" },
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
  const { iconBg, actionText } = feature.color;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="[perspective:1000px] h-full"
    >
      {/* Static hover trigger — doesn't move, so hit area stays stable */}
      <div className="group h-full">
        {/* Flip container */}
        <div className="relative h-full [transform-style:preserve-3d] transition-transform duration-500 group-hover:[transform:rotateY(180deg)]">
          {/* Front face */}
          <div
            className={`h-full bg-white rounded-2xl p-6 shadow-sm border border-gray-100 [backface-visibility:hidden] text-left${
              feature.action ? " cursor-pointer" : ""
            }`}
            onClick={feature.action}
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${iconBg}`}>
              <img
                src={feature.imgSrc}
                alt=""
                aria-hidden="true"
                className="w-7 h-7 object-contain mix-blend-multiply"
              />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
            <p className="text-gray-600">{feature.description}</p>
            {feature.action && feature.actionLabel && (
              <span className={`inline-flex items-center gap-1 mt-3 text-sm font-medium ${actionText}`}>
                {feature.actionLabel} <ArrowRight className="size-4" aria-hidden="true" />
              </span>
            )}
          </div>
          {/* Back face */}
          <div className="absolute inset-0 bg-teal-600 rounded-2xl p-6 shadow-sm [backface-visibility:hidden] [transform:rotateY(180deg)] flex flex-col items-center justify-center text-center">
            <p className="text-white text-base font-medium leading-relaxed">{feature.hoverStat}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

interface HowItWorksCardProps {
  item: HowItWorksStep;
  index: number;
}

function HowItWorksCard({ item, index }: HowItWorksCardProps) {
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
    </motion.div>
  );
}

interface FooterLink {
  label: string;
  href?: string;
  onClick?: () => void;
  comingSoon?: boolean;
}

interface FooterLinkGroupProps {
  title: string;
  links: FooterLink[];
}

function FooterLinkGroup({ title, links }: FooterLinkGroupProps) {
  return (
    <div>
      <h4 className="font-semibold mb-4 text-gray-900">{title}</h4>
      <ul className="space-y-2 text-gray-500">
        {links.map((link) => (
          <li key={link.label}>
            {link.comingSoon ? (
              <span className="flex items-center gap-2 text-gray-400 cursor-default">
                {link.label}
                <span className="text-xs bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded-full leading-none">Soon</span>
              </span>
            ) : link.onClick ? (
              <button type="button" onClick={link.onClick} className="hover:text-gray-900 transition-colors text-left">
                {link.label}
              </button>
            ) : (
              <a href={link.href} className="hover:text-gray-900 transition-colors">
                {link.label}
              </a>
            )}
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
  const [showPrivacy, setShowPrivacy] = useState(false);
  const features = getFeatures(() => setShowLocateInfo(true), onConcierge, onTrust, onEmployerBenefits);

  return (
    <div className="min-h-screen bg-teal-50">
      <LocateInfoModal isOpen={showLocateInfo} onClose={() => setShowLocateInfo(false)} />

      {/* Privacy Policy Modal */}
      {showPrivacy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
              <h2 className="text-xl font-semibold text-gray-900">Privacy Policy</h2>
              <button type="button" onClick={() => setShowPrivacy(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="size-5 text-gray-500" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 text-gray-600 text-sm leading-relaxed space-y-4">
              <p className="text-gray-400 italic">Privacy policy content coming soon.</p>
            </div>
          </div>
        </div>
      )}
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white backdrop-blur-md border-b border-gray-200 shadow-sm pt-safe">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo />
            <div className="hidden md:flex items-center gap-8">
              <NavLink href="#features">Features</NavLink>
              <NavLink href="#how-it-works">How It Works</NavLink>
              <NavLink onClick={onEmployerBenefits}>
                Employer Benefits
              </NavLink>
              <NavLink onClick={onConcierge}>Concierge</NavLink>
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
                CareWayr helps every family find safe, reliable childcare through objective data, transparent information, and a platform with everything in one place.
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
              </div>
            </motion.div>
            <motion.div
              {...ANIMATION_VARIANTS.fadeInScale}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src="/map-preview.png"
                  alt="CareWayr map showing licensed childcare centers in San Jose"
                  className="w-full object-cover"
                />
              </div>
            </motion.div>
          </div>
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
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              3 Simple Steps
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Lead to licensed childcare centers that meet your needs.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS_STEPS.map((item, index) => (
              <HowItWorksCard
                key={item.step}
                item={item}
                index={index}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Our Story Section */}
      <section id="mission" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            {...ANIMATION_VARIANTS.fadeInUp}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative flex items-center justify-center mb-12"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center">Our Story</h2>
            <button
              type="button"
              onClick={onAbout}
              className="absolute right-0 text-teal-600 hover:text-teal-700 font-medium transition-colors flex items-center gap-1"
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
              <p className="mb-6 leading-relaxed text-center">
                CareWayr started when our founder, Sadhana Akella Mishra, was going through the same
                process every parent faces — the searching, the scattered resources, the site visits,
                the waitlists. Her employer offered generous maternity leave and a childcare subsidy —
                support that only 13% of US workers have access to — and the process was still
                overwhelming. At the same time, headlines were exposing childcare centers with long
                lists of state violations still operating, with no easy way for parents to know.
                Finding care is hard enough. Knowing whether that care is safe shouldn't be a
                separate battle.
              </p>
              <p className="text-gray-900 font-medium text-xl leading-relaxed text-center">
                We built CareWayr to bring it all together. One platform with objective inspection
                records, verified center data, and location-based search — so that every family can
                find childcare that's not just available, but trustworthy. No paid listings. No
                guesswork. Just the information every parent deserves.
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
      <footer className="bg-white border-t border-gray-200 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <img src="/logo.png" alt="" className="h-10 w-auto rounded-lg" aria-hidden="true" />
                <span className="text-xl font-semibold">
                  <span className="text-teal-600">Care</span>
                  <span className="text-orange-500">Wayr</span>
                </span>
              </div>
              <p className="text-gray-500">Helping families find quality childcare.</p>
            </div>
            <FooterLinkGroup title="Product" links={[
              { label: "Features", href: "#features" },
              { label: "For Daycares", comingSoon: true },
            ]} />
            <FooterLinkGroup title="Company" links={[
              { label: "About", onClick: onAbout },
              { label: "Blog", comingSoon: true },
            ]} />
            <FooterLinkGroup title="Concierge" links={[
              { label: "Concierge", onClick: onConcierge },
              { label: "Privacy", onClick: () => setShowPrivacy(true) },
            ]} />
          </div>
          <div className="border-t border-gray-200 pt-8 text-center text-gray-500 space-y-3">
            <div className="max-w-2xl mx-auto bg-gray-50 rounded-xl px-5 py-4 text-xs text-gray-500 text-left">
              <p className="font-semibold text-gray-700 mb-1">Your Privacy Matters</p>
              <p>
                CareWayr collects your name and email to create your account. We use your search location to find
                childcare near you — we don't store your location history. We never sell your data or share it with
                childcare centers or advertisers. You can request to view, update, or delete your data anytime at{" "}
                <a href="mailto:privacy@carewayr.com" className="text-teal-600 hover:underline">privacy@carewayr.com</a>.
              </p>
            </div>
            <p className="text-xs text-gray-400 max-w-2xl mx-auto">
              CareWayr is intended as a supplemental resource to help families explore childcare options. It is not a replacement for a parent's own due diligence.
            </p>
            <p>&copy; {new Date().getFullYear()} CareWayr. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
