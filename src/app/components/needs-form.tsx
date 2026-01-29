import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Baby,
  Building2,
  GraduationCap,
  Clock,
  CalendarDays,
  Users,
} from "lucide-react";

export interface Child {
  id: string;
  age: string;
}

export interface CareNeeds {
  children: Child[];
  careTypes: string[];
  daysNeeded: string[];
  startTime: string;
  endTime: string;
  startDate: string;
}

interface NeedsFormProps {
  onSubmit: (needs: CareNeeds) => void;
  onBack: () => void;
}

const careTypeOptions = [
  {
    id: "daycare",
    label: "Daycare Center",
    description: "Full-day care for infants and toddlers",
    icon: Baby,
  },
  {
    id: "preschool",
    label: "Preschool",
    description: "Early education for ages 3-5",
    icon: GraduationCap,
  },
  {
    id: "after-school",
    label: "After-School Care",
    description: "Care after school hours",
    icon: Clock,
  },
  {
    id: "before-school",
    label: "Before-School Care",
    description: "Early morning care before school",
    icon: Clock,
  },
  {
    id: "overnight-care",
    label: "Overnight Care",
    description: "Late night programs",
    icon: CalendarDays,
  },
  {
    id: "drop-in",
    label: "Drop-In Care",
    description: "Flexible, as-needed care",
    icon: Users,
  },
];

const daysOfWeek = [
  { id: "monday", label: "Mon" },
  { id: "tuesday", label: "Tue" },
  { id: "wednesday", label: "Wed" },
  { id: "thursday", label: "Thu" },
  { id: "friday", label: "Fri" },
  { id: "saturday", label: "Sat" },
  { id: "sunday", label: "Sun" },
];

const startDateOptions = [
  { id: "immediately", label: "Immediately" },
  { id: "2-weeks", label: "Within 2 weeks" },
  { id: "1-month", label: "Within 1 month" },
  { id: "2-months", label: "Within 2 months" },
  { id: "3-months", label: "Within 3 months" },
  { id: "flexible", label: "Flexible / Just browsing" },
];

const ageOptions = [
  "0-6 months",
  "6-12 months",
  "1 year",
  "2 years",
  "3 years",
  "4 years",
  "5 years",
  "6+ years",
];

export function NeedsForm({ onSubmit, onBack }: NeedsFormProps) {
  const [children, setChildren] = useState<Child[]>([
    { id: "1", age: "" },
  ]);
  const [careTypes, setCareTypes] = useState<string[]>([]);
  const [daysNeeded, setDaysNeeded] = useState<string[]>([]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("18:00");
  const [startDate, setStartDate] = useState("");

  const addChild = () => {
    setChildren([...children, { id: Date.now().toString(), age: "" }]);
  };

  const removeChild = (id: string) => {
    if (children.length > 1) {
      setChildren(children.filter((c) => c.id !== id));
    }
  };

  const updateChildAge = (id: string, age: string) => {
    setChildren(children.map((c) => (c.id === id ? { ...c, age } : c)));
  };

  const toggleCareType = (typeId: string) => {
    setCareTypes((prev) =>
      prev.includes(typeId)
        ? prev.filter((t) => t !== typeId)
        : [...prev, typeId]
    );
  };

  const toggleDay = (dayId: string) => {
    setDaysNeeded((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      children,
      careTypes,
      daysNeeded,
      startTime,
      endTime,
      startDate,
    });
  };

  const isFormValid =
    children.every((c) => c.age) &&
    careTypes.length > 0 &&
    daysNeeded.length > 0 &&
    startDate;

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="bg-teal-600 border-b border-teal-700">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="CarefullyCare"
                className="h-10 w-auto rounded-lg"
              />
              <span className="text-xl font-semibold text-white">
                CarefullyCare
              </span>
            </div>
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-white/90 hover:text-white transition-colors"
            >
              <ArrowLeft className="size-4" />
              Back
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Tell Us About Your Care Needs
            </h1>
            <p className="text-xl text-gray-600">
              Help us find the perfect match for your family
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-10">
            {/* Children Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-3">
                <img src="/baby-icon.png" alt="Child" className="size-10" />
                Children Needing Care
              </h2>
              <div className="space-y-4">
                {children.map((child, index) => (
                  <div
                    key={child.id}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl"
                  >
                    <span className="text-sm font-medium text-gray-500 w-20">
                      Child {index + 1}
                    </span>
                    <select
                      value={child.age}
                      onChange={(e) => updateChildAge(child.id, e.target.value)}
                      className="flex-1 px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select age</option>
                      {ageOptions.map((age) => (
                        <option key={age} value={age}>
                          {age}
                        </option>
                      ))}
                    </select>
                    {children.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeChild(child.id)}
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="size-5" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addChild}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  <Plus className="size-5" />
                  Add Another Child
                </button>
              </div>
            </motion.section>

            {/* Care Type Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <Building2 className="size-5 text-blue-600" />
                Type of Care Needed
              </h2>
              <p className="text-gray-600 mb-4">Select all that apply</p>
              <div className="grid sm:grid-cols-2 gap-4">
                {careTypeOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => toggleCareType(option.id)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      careTypes.includes(option.id)
                        ? "border-blue-600 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300 bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-lg ${
                          careTypes.includes(option.id)
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <option.icon className="size-5" />
                      </div>
                      <div>
                        <p
                          className={`font-medium ${
                            careTypes.includes(option.id)
                              ? "text-blue-900"
                              : "text-gray-900"
                          }`}
                        >
                          {option.label}
                        </p>
                        <p className="text-sm text-gray-500">
                          {option.description}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </motion.section>

            {/* Days Needed Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <CalendarDays className="size-5 text-blue-600" />
                Days of the Week
              </h2>
              <p className="text-gray-600 mb-4">
                Which days do you need care?
              </p>
              <div className="flex flex-wrap gap-3">
                {daysOfWeek.map((day) => (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleDay(day.id)}
                    className={`px-6 py-3 rounded-xl font-medium transition-all ${
                      daysNeeded.includes(day.id)
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {day.label}
                  </button>
                ))}
              </div>
            </motion.section>

            {/* Time Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <Clock className="size-5 text-blue-600" />
                Desired Hours
              </h2>
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Drop-off Time
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pick-up Time
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </motion.section>

            {/* Start Date Section */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <CalendarDays className="size-5 text-blue-600" />
                When Do You Need to Start?
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {startDateOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStartDate(option.id)}
                    className={`px-4 py-3 rounded-xl font-medium transition-all ${
                      startDate === option.id
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </motion.section>

            {/* Submit Button */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="flex justify-center"
            >
              <button
                type="submit"
                disabled={!isFormValid}
                className={`inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-semibold text-lg transition-all ${
                  isFormValid
                    ? "bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/25"
                    : "bg-gray-200 text-gray-500 cursor-not-allowed"
                }`}
              >
                Find Matching Daycares
                <ArrowRight className="size-5" />
              </button>
            </motion.div>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
