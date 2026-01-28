import { useState, useMemo } from "react";
import { ArrowLeft, Search, MapPin, SlidersHorizontal, X } from "lucide-react";
import { DaycareCard, type Daycare } from "@/app/components/daycare-card";
import { DaycareDetail } from "@/app/components/daycare-detail";
import { LandingPage } from "@/app/components/landing-page";
import { NeedsForm, type CareNeeds } from "@/app/components/needs-form";

// Default location: 447 McLeod Street, Livermore, CA 94550
const USER_LOCATION = { lat: 37.68058, lng: -121.76437 };

// Daycare coordinates for Livermore/Tri-Valley area
const daycareCoordinates: Record<string, { lat: number; lng: number }> = {
  "1": { lat: 37.6762, lng: -121.7654 },  // Livermore
  "2": { lat: 37.6845, lng: -121.7789 },  // Livermore
  "3": { lat: 37.6698, lng: -121.7512 },  // Livermore
  "4": { lat: 37.6921, lng: -121.7834 },  // Livermore
  "5": { lat: 37.6587, lng: -121.7423 },  // Livermore
  "6": { lat: 37.7021, lng: -121.9352 },  // Dublin
  "7": { lat: 37.7156, lng: -121.9287 },  // Dublin
  "8": { lat: 37.6984, lng: -121.9156 },  // Dublin
  "9": { lat: 37.6623, lng: -121.8745 },  // Pleasanton
  "10": { lat: 37.6578, lng: -121.8912 }, // Pleasanton
  "11": { lat: 37.6734, lng: -121.8823 }, // Pleasanton
  "12": { lat: 37.6489, lng: -121.8654 }, // Pleasanton
  "13": { lat: 37.6856, lng: -121.8978 }, // Pleasanton
  "14": { lat: 37.7234, lng: -121.9456 }, // Dublin
  "15": { lat: 37.7312, lng: -121.9234 }, // Dublin
  "16": { lat: 37.8045, lng: -121.9712 }, // San Ramon
  "17": { lat: 37.7823, lng: -121.9534 }, // San Ramon
  "18": { lat: 37.7956, lng: -121.9823 }, // San Ramon
  "19": { lat: 37.6234, lng: -121.7156 }, // Livermore (south)
  "20": { lat: 37.7534, lng: -122.0234 }, // Castro Valley
  "21": { lat: 37.6712, lng: -121.6234 }, // Tracy
  "22": { lat: 37.7389, lng: -121.4423 }, // Tracy
  "23": { lat: 37.6956, lng: -121.5867 }, // Mountain House
  "24": { lat: 37.5623, lng: -121.9823 }, // Fremont
  "25": { lat: 37.5478, lng: -121.9656 }, // Fremont
};

// Livermore/Tri-Valley area daycare data
const triValleyDaycares: Daycare[] = [
  {
    id: "1",
    name: "KinderCare Learning Center - Livermore",
    image: "https://images.unsplash.com/photo-1587323655395-b1c77a12c89a?w=800&auto=format&fit=crop&q=60",
    distance: 0.4,
    address: "1362 Railroad Avenue, Livermore, CA 94550",
    price: 2200,
    ageRange: "Infants (0-1)",
    capacity: 85,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Full-service childcare center offering infant through pre-K programs with a focus on school readiness and developmental milestones.",
    firstLicensedDate: "1998-06-15",
    lastInspectionDate: "2024-10-22",
    totalInspections: 52,
    totalComplaints: 0
  },
  {
    id: "2",
    name: "Bright Horizons at Livermore",
    image: "https://images.unsplash.com/photo-1615489548573-8165c2c35e1b?w=800&auto=format&fit=crop&q=60",
    distance: 0.8,
    address: "2580 Constitution Drive, Livermore, CA 94551",
    price: 2450,
    ageRange: "Toddlers (1-3)",
    capacity: 120,
    openTime: "7:00 AM",
    closeTime: "6:00 PM",
    description: "Award-winning early education program with STEM curriculum and experienced teachers. Part of the nationally recognized Bright Horizons family.",
    firstLicensedDate: "2005-03-20",
    lastInspectionDate: "2024-11-15",
    totalInspections: 38,
    totalComplaints: 0
  },
  {
    id: "3",
    name: "The Growing Tree Preschool",
    image: "https://images.unsplash.com/photo-1557322888-f5e5bda275bf?w=800&auto=format&fit=crop&q=60",
    distance: 1.2,
    address: "543 Olivina Avenue, Livermore, CA 94551",
    price: 1850,
    ageRange: "Preschool (3-5)",
    capacity: 48,
    openTime: "7:30 AM",
    closeTime: "5:30 PM",
    description: "Play-based learning environment focusing on social-emotional development and kindergarten readiness in a nurturing setting.",
    firstLicensedDate: "2001-09-10",
    lastInspectionDate: "2024-09-28",
    totalInspections: 46,
    totalComplaints: 1
  },
  {
    id: "4",
    name: "Little Explorers Academy",
    image: "https://images.unsplash.com/photo-1557452765-5b57d100c1dc?w=800&auto=format&fit=crop&q=60",
    distance: 1.5,
    address: "1987 First Street, Livermore, CA 94550",
    price: 2100,
    ageRange: "Toddlers (1-3)",
    capacity: 65,
    openTime: "6:30 AM",
    closeTime: "6:00 PM",
    description: "Discovery-based curriculum encouraging curiosity and exploration. Outdoor learning garden and sensory play areas.",
    firstLicensedDate: "2012-04-05",
    lastInspectionDate: "2024-12-01",
    totalInspections: 24,
    totalComplaints: 0
  },
  {
    id: "5",
    name: "Sunshine Kids Child Care",
    image: "https://images.unsplash.com/photo-1567405258710-35a7015252c0?w=800&auto=format&fit=crop&q=60",
    distance: 2.1,
    address: "4055 East Avenue, Livermore, CA 94550",
    price: 1750,
    ageRange: "Infants (0-1)",
    capacity: 40,
    openTime: "7:00 AM",
    closeTime: "6:00 PM",
    description: "Family-owned childcare center providing loving care for infants and toddlers with low teacher-to-child ratios.",
    firstLicensedDate: "1995-11-30",
    lastInspectionDate: "2024-08-15",
    totalInspections: 58,
    totalComplaints: 0
  },
  {
    id: "6",
    name: "The Learning Experience - Dublin",
    image: "https://images.unsplash.com/photo-1617656698728-857894d6343e?w=800&auto=format&fit=crop&q=60",
    distance: 5.8,
    address: "7494 San Ramon Road, Dublin, CA 94568",
    price: 2350,
    ageRange: "Preschool (3-5)",
    capacity: 150,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Proprietary L.E.A.P. curriculum with interactive learning bubbles. State-of-the-art facility with enrichment programs.",
    firstLicensedDate: "2015-08-12",
    lastInspectionDate: "2024-11-20",
    totalInspections: 18,
    totalComplaints: 0
  },
  {
    id: "7",
    name: "Primrose School of Dublin",
    image: "https://images.unsplash.com/photo-1564429238817-393bd4286b2d?w=800&auto=format&fit=crop&q=60",
    distance: 6.2,
    address: "4211 Grafton Street, Dublin, CA 94568",
    price: 2500,
    ageRange: "Toddlers (1-3)",
    capacity: 180,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Balanced Learning curriculum promoting character development and academic excellence. Beautiful purpose-built facility.",
    firstLicensedDate: "2018-02-28",
    lastInspectionDate: "2024-10-05",
    totalInspections: 14,
    totalComplaints: 0
  },
  {
    id: "8",
    name: "Dublin KinderCare",
    image: "https://images.unsplash.com/photo-1567746455504-cb3213f8f5b8?w=800&auto=format&fit=crop&q=60",
    distance: 5.5,
    address: "6767 Rickenbacker Drive, Dublin, CA 94568",
    price: 2200,
    ageRange: "School Age (5+)",
    capacity: 95,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Before and after school care with homework help, enrichment activities, and summer camp programs.",
    firstLicensedDate: "2002-07-15",
    lastInspectionDate: "2024-09-12",
    totalInspections: 44,
    totalComplaints: 1
  },
  {
    id: "9",
    name: "Hacienda Child Development Center",
    image: "https://images.unsplash.com/photo-1501686637-b7aa9c48a882?w=800&auto=format&fit=crop&q=60",
    distance: 4.2,
    address: "5600 Stoneridge Mall Road, Pleasanton, CA 94588",
    price: 2400,
    ageRange: "Infants (0-1)",
    capacity: 200,
    openTime: "6:00 AM",
    closeTime: "7:00 PM",
    description: "Corporate childcare center serving Hacienda Business Park. Extended hours and backup care available.",
    firstLicensedDate: "1990-03-01",
    lastInspectionDate: "2024-12-10",
    totalInspections: 68,
    totalComplaints: 0
  },
  {
    id: "10",
    name: "Bright Horizons at Pleasanton",
    image: "https://images.unsplash.com/photo-1560130958-0ea787c275de?w=800&auto=format&fit=crop&q=60",
    distance: 4.8,
    address: "4060 Valley Avenue, Pleasanton, CA 94566",
    price: 2550,
    ageRange: "Preschool (3-5)",
    capacity: 110,
    openTime: "7:00 AM",
    closeTime: "6:00 PM",
    description: "Research-based curriculum with focus on early literacy and STEAM education. Outdoor learning spaces.",
    firstLicensedDate: "2008-11-15",
    lastInspectionDate: "2024-10-28",
    totalInspections: 32,
    totalComplaints: 0
  },
  {
    id: "11",
    name: "Valley Montessori School",
    image: "https://images.unsplash.com/photo-1564429097439-e400382dc893?w=800&auto=format&fit=crop&q=60",
    distance: 4.5,
    address: "1273 N. Livermore Avenue, Livermore, CA 94551",
    price: 2100,
    ageRange: "Preschool (3-5)",
    capacity: 75,
    openTime: "8:00 AM",
    closeTime: "5:30 PM",
    description: "Authentic Montessori education with mixed-age classrooms and hands-on learning materials. Nature-based curriculum.",
    firstLicensedDate: "1985-09-01",
    lastInspectionDate: "2024-11-05",
    totalInspections: 78,
    totalComplaints: 0
  },
  {
    id: "12",
    name: "Little Oaks Preschool - Pleasanton",
    image: "https://images.unsplash.com/photo-1567745566980-4378a3db17fc?w=800&auto=format&fit=crop&q=60",
    distance: 3.8,
    address: "4321 First Street, Pleasanton, CA 94566",
    price: 1950,
    ageRange: "Toddlers (1-3)",
    capacity: 55,
    openTime: "7:30 AM",
    closeTime: "6:00 PM",
    description: "Reggio Emilia-inspired program with project-based learning and artistic expression. Beautiful downtown location.",
    firstLicensedDate: "2010-06-20",
    lastInspectionDate: "2024-09-18",
    totalInspections: 28,
    totalComplaints: 0
  },
  {
    id: "13",
    name: "Children's Creative Learning Center",
    image: "https://images.unsplash.com/photo-1759678444870-1f09f0d9e688?w=800&auto=format&fit=crop&q=60",
    distance: 5.0,
    address: "3755 Hopyard Road, Pleasanton, CA 94588",
    price: 2250,
    ageRange: "Infants (0-1)",
    capacity: 90,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Full-service childcare from 6 weeks to kindergarten entry. Creative arts, music, and movement programs.",
    firstLicensedDate: "1997-04-10",
    lastInspectionDate: "2024-10-15",
    totalInspections: 54,
    totalComplaints: 1
  },
  {
    id: "14",
    name: "Kiddie Academy of Dublin",
    image: "https://images.unsplash.com/photo-1586694680938-9682c9e1f736?w=800&auto=format&fit=crop&q=60",
    distance: 6.5,
    address: "8705 Davona Drive, Dublin, CA 94568",
    price: 2300,
    ageRange: "Toddlers (1-3)",
    capacity: 130,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Life Essentials curriculum preparing children for school and life. Character education and healthy habits focus.",
    firstLicensedDate: "2016-01-15",
    lastInspectionDate: "2024-11-25",
    totalInspections: 16,
    totalComplaints: 0
  },
  {
    id: "15",
    name: "Stratford School - Dublin",
    image: "https://images.unsplash.com/photo-1600880291319-1a7499c191e8?w=800&auto=format&fit=crop&q=60",
    distance: 6.8,
    address: "3800 Broder Boulevard, Dublin, CA 94568",
    price: 2800,
    ageRange: "Preschool (3-5)",
    capacity: 200,
    openTime: "7:00 AM",
    closeTime: "6:00 PM",
    description: "Advanced academics with focus on early reading, math, and science. Music, Mandarin, and computer classes included.",
    firstLicensedDate: "2011-08-20",
    lastInspectionDate: "2024-12-05",
    totalInspections: 26,
    totalComplaints: 0
  },
  {
    id: "16",
    name: "Tutor Time - San Ramon",
    image: "https://images.unsplash.com/photo-1587323655395-b1c77a12c89a?w=800&auto=format&fit=crop&q=60",
    distance: 9.2,
    address: "2301 Camino Ramon, San Ramon, CA 94583",
    price: 2400,
    ageRange: "Infants (0-1)",
    capacity: 140,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "LifeSmart curriculum with emphasis on confidence building and social skills. Secure facility with parent app.",
    firstLicensedDate: "2003-05-12",
    lastInspectionDate: "2024-10-02",
    totalInspections: 42,
    totalComplaints: 0
  },
  {
    id: "17",
    name: "KinderCare - San Ramon",
    image: "https://images.unsplash.com/photo-1615489548573-8165c2c35e1b?w=800&auto=format&fit=crop&q=60",
    distance: 8.5,
    address: "9015 Alcosta Boulevard, San Ramon, CA 94583",
    price: 2350,
    ageRange: "Toddlers (1-3)",
    capacity: 110,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Research-based curriculum with dedicated teachers and flexible scheduling options for busy families.",
    firstLicensedDate: "1999-11-01",
    lastInspectionDate: "2024-09-25",
    totalInspections: 50,
    totalComplaints: 1
  },
  {
    id: "18",
    name: "The Goddard School - San Ramon",
    image: "https://images.unsplash.com/photo-1557322888-f5e5bda275bf?w=800&auto=format&fit=crop&q=60",
    distance: 9.8,
    address: "11550 Alcosta Boulevard, San Ramon, CA 94583",
    price: 2600,
    ageRange: "Preschool (3-5)",
    capacity: 160,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "FLEX Learning Program with focus on STEAM education. State-of-the-art facility with enrichment activities.",
    firstLicensedDate: "2014-03-25",
    lastInspectionDate: "2024-11-18",
    totalInspections: 20,
    totalComplaints: 0
  },
  {
    id: "19",
    name: "Livermore Valley Charter Prep Preschool",
    image: "https://images.unsplash.com/photo-1557452765-5b57d100c1dc?w=800&auto=format&fit=crop&q=60",
    distance: 3.2,
    address: "2451 Portola Avenue, Livermore, CA 94551",
    price: 1650,
    ageRange: "Preschool (3-5)",
    capacity: 60,
    openTime: "8:00 AM",
    closeTime: "3:00 PM",
    description: "Academic-focused preschool with seamless transition to charter elementary school. Small class sizes.",
    firstLicensedDate: "2009-08-15",
    lastInspectionDate: "2024-08-30",
    totalInspections: 30,
    totalComplaints: 0
  },
  {
    id: "20",
    name: "Creative Kids Learning Center - Castro Valley",
    image: "https://images.unsplash.com/photo-1567405258710-35a7015252c0?w=800&auto=format&fit=crop&q=60",
    distance: 12.5,
    address: "20095 Redwood Road, Castro Valley, CA 94546",
    price: 2150,
    ageRange: "Toddlers (1-3)",
    capacity: 85,
    openTime: "7:00 AM",
    closeTime: "6:00 PM",
    description: "Arts-integrated curriculum fostering creativity and self-expression. Multilingual teachers on staff.",
    firstLicensedDate: "2006-02-10",
    lastInspectionDate: "2024-10-08",
    totalInspections: 36,
    totalComplaints: 0
  },
  {
    id: "21",
    name: "Tracy KinderCare",
    image: "https://images.unsplash.com/photo-1617656698728-857894d6343e?w=800&auto=format&fit=crop&q=60",
    distance: 15.2,
    address: "1775 W. Lowell Avenue, Tracy, CA 95376",
    price: 1950,
    ageRange: "Infants (0-1)",
    capacity: 120,
    openTime: "6:00 AM",
    closeTime: "6:30 PM",
    description: "Comprehensive childcare with infant through school-age programs. Convenient location near I-580.",
    firstLicensedDate: "2000-10-20",
    lastInspectionDate: "2024-09-15",
    totalInspections: 48,
    totalComplaints: 1
  },
  {
    id: "22",
    name: "La Petite Academy - Tracy",
    image: "https://images.unsplash.com/photo-1564429238817-393bd4286b2d?w=800&auto=format&fit=crop&q=60",
    distance: 18.5,
    address: "875 W. 11th Street, Tracy, CA 95376",
    price: 1850,
    ageRange: "Preschool (3-5)",
    capacity: 100,
    openTime: "6:30 AM",
    closeTime: "6:00 PM",
    description: "Learn, play, and grow curriculum with kindergarten preparation. Spanish language enrichment program.",
    firstLicensedDate: "1998-04-05",
    lastInspectionDate: "2024-11-02",
    totalInspections: 52,
    totalComplaints: 0
  },
  {
    id: "23",
    name: "Mountain House KinderCare",
    image: "https://images.unsplash.com/photo-1567746455504-cb3213f8f5b8?w=800&auto=format&fit=crop&q=60",
    distance: 14.8,
    address: "551 S. Central Parkway, Mountain House, CA 95391",
    price: 2100,
    ageRange: "Toddlers (1-3)",
    capacity: 130,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "New facility serving Mountain House community. Age-appropriate learning with experienced teachers.",
    firstLicensedDate: "2019-06-01",
    lastInspectionDate: "2024-12-08",
    totalInspections: 10,
    totalComplaints: 0
  },
  {
    id: "24",
    name: "Bright Horizons at Fremont",
    image: "https://images.unsplash.com/photo-1501686637-b7aa9c48a882?w=800&auto=format&fit=crop&q=60",
    distance: 18.2,
    address: "47100 Bayside Parkway, Fremont, CA 94538",
    price: 2650,
    ageRange: "Infants (0-1)",
    capacity: 175,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Premium childcare facility serving tech company employees. Backup care and flexible enrollment.",
    firstLicensedDate: "2007-09-15",
    lastInspectionDate: "2024-10-22",
    totalInspections: 34,
    totalComplaints: 0
  },
  {
    id: "25",
    name: "The Learning Experience - Fremont",
    image: "https://images.unsplash.com/photo-1560130958-0ea787c275de?w=800&auto=format&fit=crop&q=60",
    distance: 19.5,
    address: "39675 Cedar Boulevard, Fremont, CA 94560",
    price: 2450,
    ageRange: "School Age (5+)",
    capacity: 160,
    openTime: "6:30 AM",
    closeTime: "6:30 PM",
    description: "Before and after school programs with enrichment activities. Summer camp and holiday care available.",
    firstLicensedDate: "2017-03-10",
    lastInspectionDate: "2024-11-12",
    totalInspections: 14,
    totalComplaints: 0
  }
];

type AppView = "landing" | "needs-form" | "search";

interface Filters {
  maxDistance: number;
  ageGroups: string[];
}

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>("landing");
  const [careNeeds, setCareNeeds] = useState<CareNeeds | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDaycare, setSelectedDaycare] = useState<Daycare | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    maxDistance: 25,
    ageGroups: []
  });

  const ageGroupOptions = [
    "Infants (0-1)",
    "Toddlers (1-3)",
    "Preschool (3-5)",
    "School Age (5+)"
  ];

  // Filter and sort daycares
  const filteredDaycares = useMemo(() => {
    let filtered = triValleyDaycares.filter(daycare => {
      // Search filter
      const matchesSearch = daycare.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           daycare.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           daycare.description.toLowerCase().includes(searchQuery.toLowerCase());

      // Distance filter
      const matchesDistance = daycare.distance <= filters.maxDistance;

      // Age group filter
      const matchesAgeGroup = filters.ageGroups.length === 0 ||
                             filters.ageGroups.includes(daycare.ageRange);

      return matchesSearch && matchesDistance && matchesAgeGroup;
    });

    // Sort by distance
    filtered.sort((a, b) => a.distance - b.distance);
    return filtered;
  }, [searchQuery, filters]);

  // Generate map URL
  const getMapUrl = () => {
    if (selectedDaycare) {
      const coords = daycareCoordinates[selectedDaycare.id];
      if (coords) {
        return `https://www.google.com/maps?q=${coords.lat},${coords.lng}&z=15&output=embed`;
      }
    }
    return `https://www.google.com/maps?q=${USER_LOCATION.lat},${USER_LOCATION.lng}&z=12&output=embed`;
  };

  // Show landing page
  if (currentView === "landing") {
    return <LandingPage onGetStarted={() => setCurrentView("needs-form")} />;
  }

  // Show needs form
  if (currentView === "needs-form") {
    return (
      <NeedsForm
        onSubmit={(needs) => {
          setCareNeeds(needs);
          setCurrentView("search");
        }}
        onBack={() => setCurrentView("landing")}
      />
    );
  }

  const activeFilterCount = (filters.maxDistance < 25 ? 1 : 0) + filters.ageGroups.length;

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shrink-0">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="CarefullyCare Logo"
                className="h-10 w-auto rounded-lg"
              />
              <span className="text-xl font-semibold text-gray-900">CarefullyCare</span>
            </div>
            <button
              onClick={() => setCurrentView("needs-form")}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="size-4" />
              Edit Preferences
            </button>
          </div>
        </div>
      </header>

      {/* Main Content - 50/50 Split Screen */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Filters Modal - Slides in from left */}
        {showFilters && (
          <>
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/20 z-40"
              onClick={() => setShowFilters(false)}
            />
            {/* Filters Panel */}
            <div className="absolute left-0 top-0 bottom-0 w-80 bg-white shadow-2xl z-50 flex flex-col">
              {/* Filters Header */}
              <div className="p-4 border-b border-gray-200 flex items-center justify-between shrink-0">
                <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
                <button
                  onClick={() => setShowFilters(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="size-5 text-gray-500" />
                </button>
              </div>

              {/* Filters Content */}
              <div className="flex-1 overflow-y-auto p-4">
                {/* Distance Filter */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-900 mb-3">
                    Maximum Distance
                  </label>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="text-2xl font-bold text-blue-600 mb-2">
                      {filters.maxDistance} miles
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="25"
                      value={filters.maxDistance}
                      onChange={(e) => setFilters({ ...filters, maxDistance: parseInt(e.target.value) })}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-2">
                      <span>1 mi</span>
                      <span>25 mi</span>
                    </div>
                  </div>
                </div>

                {/* Age Group Filter */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-900 mb-3">
                    Age Group
                  </label>
                  <div className="space-y-2">
                    {ageGroupOptions.map((age) => (
                      <button
                        key={age}
                        onClick={() => {
                          setFilters({
                            ...filters,
                            ageGroups: filters.ageGroups.includes(age)
                              ? filters.ageGroups.filter(a => a !== age)
                              : [...filters.ageGroups, age]
                          });
                        }}
                        className={`w-full px-4 py-3 rounded-xl text-left font-medium transition-colors ${
                          filters.ageGroups.includes(age)
                            ? "bg-blue-600 text-white"
                            : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {age}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Filters Footer */}
              <div className="p-4 border-t border-gray-200 shrink-0 space-y-2">
                <button
                  onClick={() => setFilters({ maxDistance: 25, ageGroups: [] })}
                  className="w-full py-3 text-gray-600 hover:text-gray-900 font-medium transition-colors"
                >
                  Reset Filters
                </button>
                <button
                  onClick={() => setShowFilters(false)}
                  className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
                >
                  Show {filteredDaycares.length} Results
                </button>
              </div>
            </div>
          </>
        )}

        {/* Left Half - Results */}
        <div className="w-full md:w-1/2 flex flex-col border-r border-gray-200 bg-white">
          {/* Search Bar & Filter Button */}
          <div className="p-4 border-b border-gray-100 shrink-0">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <button
                onClick={() => setShowFilters(true)}
                className={`px-4 py-3 rounded-xl border transition-colors flex items-center gap-2 ${
                  activeFilterCount > 0
                    ? "bg-blue-50 border-blue-200 text-blue-700"
                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                }`}
              >
                <SlidersHorizontal className="size-5" />
                {activeFilterCount > 0 && (
                  <span className="bg-blue-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
            <div className="flex items-center justify-between mt-3">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-900">{filteredDaycares.length}</span> daycare centers
              </p>
              <p className="text-xs text-gray-500">
                Near Livermore, CA
              </p>
            </div>
          </div>

          {/* Results List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredDaycares.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="size-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">No daycare centers found</p>
                <p className="text-gray-500 text-sm mt-1">Try adjusting your filters or search</p>
              </div>
            ) : (
              filteredDaycares.map(daycare => (
                <DaycareCard
                  key={daycare.id}
                  daycare={daycare}
                  isSelected={selectedDaycare?.id === daycare.id}
                  onClick={() => setSelectedDaycare(daycare)}
                />
              ))
            )}
          </div>
        </div>

        {/* Right Half - Map or Detail View */}
        <div className="hidden md:flex w-1/2 flex-col">
          {selectedDaycare ? (
            <DaycareDetail
              daycare={selectedDaycare}
              onClose={() => setSelectedDaycare(null)}
            />
          ) : (
            <div className="flex-1 relative">
              <iframe
                title="Map"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                src={getMapUrl()}
                allowFullScreen
              />
              <div className="absolute top-4 left-4 bg-white rounded-xl shadow-lg p-4 max-w-xs">
                <h3 className="font-semibold text-gray-900 mb-1">Select a daycare</h3>
                <p className="text-sm text-gray-600">
                  Click on a daycare from the list to view details and location
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Detail Modal */}
      {selectedDaycare && (
        <div className="md:hidden fixed inset-0 z-50 bg-white">
          <DaycareDetail
            daycare={selectedDaycare}
            onClose={() => setSelectedDaycare(null)}
          />
        </div>
      )}
    </div>
  );
}
