import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

interface AboutPageProps {
  onBack: () => void;
}

export function AboutPage({ onBack }: AboutPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button
              onClick={onBack}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <img
                src="/logo.png"
                alt="Carefullycare"
                className="h-10 w-auto rounded-lg"
              />
              <span className="text-xl font-semibold">
                <span className="text-teal-600">Care</span>
                <span className="text-orange-500">fully</span>
                <span className="text-teal-600">care</span>
              </span>
            </button>
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-[rgb(84,187,186)] hover:text-teal-700 transition-colors"
            >
              <ArrowLeft className="size-4" />
              Back to Home
            </button>
          </div>
        </div>
      </nav>

      {/* About Us Content */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
              About Us
            </h1>
            <p className="text-xl text-gray-600">
              Meet the team behind CarefullyCare
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white rounded-2xl p-8 sm:p-12 shadow-sm border border-gray-100"
          >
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

              {/* Fletcher info */}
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
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; 2026 CarefullyCare. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
