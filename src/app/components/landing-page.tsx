import { motion } from "motion/react";
import {
  Search,
  Star,
  Clock,
  MapPin,
  Heart,
  CheckCircle,
  ArrowRight,
  Sparkles,
} from "lucide-react";

interface LandingPageProps {
  onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {

  const features = [
    {
      icon: MapPin,
      title: "Neighborhood Focus",
      description:
        "Discover quality childcare options that suit your life.",
    },
    {
      icon: Search,
      title: "Smart Search",
      description:
        "Find childcares by location, price, age group, and ratings with our intelligent filters.",
    },
    {
      icon: Clock,
      title: "Real-Time Availability",
      description:
        "See current openings and schedule tours directly through our platform.",
    },
  ];

  const howItWorks = [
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-teal-600 backdrop-blur-md border-b border-teal-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Carefullycare"
                className="h-10 w-auto rounded-lg"
              />
              <span className="text-xl font-semibold text-white">
                Carefullycare
              </span>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <a
                href="#features"
                className="text-white/90 hover:text-white transition-colors"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="text-white/90 hover:text-white transition-colors"
              >
                How It Works
              </a>
              <a
                href="#mission"
                className="text-white/90 hover:text-white transition-colors"
              >
                Our Mission
              </a>
            </div>
            <button
              onClick={onGetStarted}
              className="bg-white text-teal-600 px-5 py-2 rounded-full font-medium hover:bg-teal-50 transition-colors"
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
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Sparkles className="size-4" />
                Trusted by families in CA
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
                Find the Perfect{" "}
                <span className="text-blue-600">Childcare</span> for Your Little
                One
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Discover, compare, and connect with quality childcare centers in
                your neighborhood. Because your child deserves the best start.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={onGetStarted}
                  className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-700 transition-all hover:shadow-lg hover:shadow-blue-600/25"
                >
                  Start Your Search
                  <ArrowRight className="size-5" />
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
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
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
              {/* Floating cards */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="absolute -left-6 top-1/4 bg-white rounded-xl shadow-lg p-4 hidden lg:block"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-green-100 p-2 rounded-lg">
                    <CheckCircle className="size-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Verified</p>
                    <p className="text-sm text-gray-500">Licensed Centers</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mission Statement Section */}
      <section className="py-12 bg-white border-y border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-xl sm:text-2xl text-gray-700 text-center leading-relaxed font-medium"
          >
            Carefullycare.com was born of the idea that everyone should have access to childcare, no matter what your economic or employment status is, where you work or where you live.
          </motion.p>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Find the Right Fit
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our platform makes it easy to discover, compare, and choose the
              perfect childcare for your family.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md hover:border-blue-100 transition-all group"
              >
                <div className="bg-blue-100 w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-600 transition-colors">
                  <feature.icon className="size-6 text-blue-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50"
      >
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Find Your Perfect Childcare in 3 Simple Steps
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We've simplified the process so you can focus on what matters
              most—your child.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-8">
            {howItWorks.map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                className="relative"
              >
                <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center h-full">
                  <div className="bg-blue-600 text-white w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-6">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">
                    {item.title}
                  </h3>
                  <p className="text-gray-600">{item.description}</p>
                </div>
                {index < howItWorks.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                    <ArrowRight className="size-8 text-gray-300" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Mission Section */}
      <section id="mission" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Our Mission
            </h2>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm border border-gray-100"
          >
            <div className="prose prose-lg max-w-none text-gray-600">
              <p className="mb-6 leading-relaxed">
                The idea for CarefullyCare was originally conceived in 2014 after reading an article about a mom who, for just one day, decided to leave her daughter in a park to play while she worked her shift at a fast food restaurant.
              </p>
              <p className="mb-6 leading-relaxed">
                The idea that a mother couldn't have her child in reliable child care for a variety of reasons struck us as a painful reality for so many parents.
              </p>
              <p className="mb-6 leading-relaxed">
                We thought about the process every parent goes through to find child care, the time it took, the multiple site visits, the arrangements, the location, making sure diapers were there every week. For a parent of limited means and limited time, this can certainly be overwhelming.
              </p>
              <p className="text-gray-900 font-medium text-xl leading-relaxed">
                Carefullycare was born to provide a resource to carefully select full care services for parents and children, especially those who have difficulty accessing services.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-3xl p-8 sm:p-12 text-center text-white relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')] opacity-50" />
            <div className="relative">
              <Heart className="size-12 mx-auto mb-6 text-blue-200" />
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Ready to Find Your Child's Second Home?
              </h2>
              <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
                Join our community of users who have found their perfect daycare
                through Carefullycare.
              </p>
              <button
                onClick={onGetStarted}
                className="inline-flex items-center justify-center gap-2 bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-50 transition-all shadow-lg"
              >
                Start Your Free Search
                <ArrowRight className="size-5" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* About Us Section */}
      <section id="about" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              About Us
            </h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm border border-gray-100"
          >
            {/* EDIT YOUR ABOUT US CONTENT HERE */}
            <div className="space-y-8 text-gray-600 leading-relaxed">

              {/* Sadh info */}
              <div className="flex items-start gap-6">
                <img
                  src="/sadh-photo.jpg"
                  alt="Sadhana Akella-Mishra"
                  className="w-24 h-24 rounded-full object-cover shrink-0 border-2 border-teal-100"
                />
                <div>
                  <p className="font-semibold text-gray-900 text-lg mb-2">
                    Sadhana Akella-Mishra - Founder/Co-Creator
                  </p>
                  <p>
                    Financial services executive with over 20 years of experience in a variety of C-Suite roles, managing institutional and regulatory risk across areas including Legal, Audit, Compliance, Information and IT Security.
                    She brings years of experience working with a multitude of startup organizations as an early-stage employee and advisor.
                  </p>
                </div>
              </div>

              {/* Matthew info */}
              <div className="flex items-start gap-6">
                <img
                  src="/matthew-photo2.0.jpg"
                  alt="Matthew Baker"
                  className="w-24 h-24 rounded-full object-cover shrink-0 border-2 border-teal-100"
                />
                <div>
                  <p className="font-semibold text-gray-900 text-lg mb-2">
                    Matthew Baker - Co-Creator
                  </p>
                  <p>
                    Geospatial expert with over 20 years of experience enabling spatial data, analysis, and visualization across a multitude of organizations and platforms.
                  </p>
                </div>
              </div>

              {/* My info */}
              <div className="flex items-start gap-6">
                <img
                  src="/fletcher-photo.PNG"
                  alt="Fletcher Morris"
                  className="w-24 h-24 rounded-full object-cover shrink-0 border-2 border-teal-100"
                />
                <div>
                  <p className="font-semibold text-gray-900 text-lg mb-2">
                    Fletcher Morris - Self-taught full-stack developer
                  </p>
                  <p>
                    Focused on building efficient, scalable applications.
                  </p>
                </div>
              </div>

              </div>
            {/* END OF EDITABLE CONTENT */}
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <img
                  src="/logo.png"
                  alt="CarefullyCare"
                  className="h-10 w-auto rounded-lg"
                />
                <span className="text-xl font-semibold">CarefullyCare</span>
              </div>
              <p className="text-gray-400">
                Helping families find quality childcare in California.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Pricing
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    For Daycares
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    About
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Blog
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Careers
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Help Center
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Contact
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Privacy
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; 2026 CarefullyCare. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
