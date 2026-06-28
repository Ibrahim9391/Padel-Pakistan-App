import React, { useState, useEffect } from "react";
import { MapPin, Ticket, Users, Menu, X, Trophy } from "lucide-react";
import { Court, Booking, MatchRequest } from "./types";
import { INITIAL_MATCH_REQUESTS, STATIC_COURTS } from "./data";
import logo from "./assets/images/padel_pakistan_logo_1782662590405.jpg";

// Sub-components
import FindCourt from "./components/FindCourt";
import BookCourt from "./components/BookCourt";
import FindPlayers from "./components/FindPlayers";

export default function App() {
  const [activeTab, setActiveTab] = useState<"find-court" | "book" | "find-players">("find-court");
  const [selectedCourt, setSelectedCourt] = useState<Court | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core local states backed by localStorage for a real-feel persistence
  const [courts, setCourts] = useState<Court[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [matches, setMatches] = useState<MatchRequest[]>([]);

  // Load persistent states on mount
  useEffect(() => {
    try {
      const storedCourts = localStorage.getItem("padel_pakistan_courts_v3");
      if (storedCourts) {
        setCourts(JSON.parse(storedCourts));
      } else {
        setCourts(STATIC_COURTS);
        localStorage.setItem("padel_pakistan_courts_v3", JSON.stringify(STATIC_COURTS));
      }

      const storedBookings = localStorage.getItem("padel_pakistan_bookings_v3");
      if (storedBookings) {
        setBookings(JSON.parse(storedBookings));
      }

      const storedMatches = localStorage.getItem("padel_pakistan_matches_v3");
      if (storedMatches) {
        setMatches(JSON.parse(storedMatches));
      } else {
        setMatches(INITIAL_MATCH_REQUESTS);
        localStorage.setItem("padel_pakistan_matches_v3", JSON.stringify(INITIAL_MATCH_REQUESTS));
      }
    } catch (e) {
      console.error("Failed to load local storage:", e);
      setCourts(STATIC_COURTS);
      setMatches(INITIAL_MATCH_REQUESTS);
    }
  }, []);

  // Sync courts to localStorage
  const handleAddCourt = (newCourt: Court) => {
    const updated = [...courts, newCourt];
    setCourts(updated);
    localStorage.setItem("padel_pakistan_courts_v3", JSON.stringify(updated));
  };

  // Sync bookings to localStorage
  const handleAddBooking = (newBooking: Booking) => {
    const updated = [newBooking, ...bookings];
    setBookings(updated);
    localStorage.setItem("padel_pakistan_bookings_v3", JSON.stringify(updated));
  };

  const handleCancelBooking = (id: string) => {
    const updated = bookings.filter((b) => b.id !== id);
    setBookings(updated);
    localStorage.setItem("padel_pakistan_bookings_v3", JSON.stringify(updated));
  };

  // Sync matches to localStorage
  const handleAddMatch = (newMatch: MatchRequest) => {
    const updated = [newMatch, ...matches];
    setMatches(updated);
    localStorage.setItem("padel_pakistan_matches_v3", JSON.stringify(updated));
  };

  const handleJoinMatch = (matchId: string, playerJoinedName: string) => {
    const updated = matches.map((match) => {
      if (match.id === matchId) {
        // Double check there are open spots and player hasn't already joined
        const hasSpots = match.spotsNeeded > match.spotsFilled;
        const alreadyJoined = match.joinedPlayers.includes(playerJoinedName);

        if (hasSpots && !alreadyJoined) {
          return {
            ...match,
            spotsFilled: match.spotsFilled + 1,
            joinedPlayers: [...match.joinedPlayers, playerJoinedName],
          };
        }
      }
      return match;
    });

    setMatches(updated);
    localStorage.setItem("padel_pakistan_matches_v3", JSON.stringify(updated));
  };

  // Bridge navigation: From "Book Now" inside court cards to Book Tab
  const handleSelectCourtForBooking = (court: Court) => {
    setSelectedCourt(court);
    setActiveTab("book");
    // Scroll to booking form
    setTimeout(() => {
      document.getElementById("booking-section")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const navItems = [
    { id: "find-court", label: "Find Court", icon: <MapPin className="w-4 h-4" /> },
    { id: "book", label: "Book Slot", icon: <Ticket className="w-4 h-4" /> },
    { id: "find-players", label: "Find Players", icon: <Users className="w-4 h-4" /> },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased">
      {/* Premium Header/Navigation Bar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 sm:h-20">
            {/* Logo / Brand */}
            <div className="flex items-center gap-3.5 cursor-pointer" onClick={() => setActiveTab("find-court")}>
              <img src={logo} alt="Padel Pakistan Logo" className="h-12 sm:h-16 w-auto rounded-lg shadow-sm" referrerPolicy="no-referrer" />
              <div className="hidden sm:flex flex-col justify-center">
                <div className="flex items-center gap-2">
                  <span className="font-black text-xl text-[#0f172a] tracking-tight leading-none font-sans uppercase">
                    Padel Pakistan
                  </span>
                </div>
                <span className="text-[10px] text-[#64748b] font-bold tracking-wider uppercase mt-1">
                  Premier Padel Portal
                </span>
              </div>
            </div>

            {/* Desktop Nav Items */}
            <nav className="hidden lg:flex items-center gap-1.5">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-tab-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold tracking-wide uppercase transition-all duration-200 ${
                      isActive
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10"
                        : "text-slate-600 hover:text-emerald-700 hover:bg-slate-50"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Mobile menu trigger button */}
            <div className="lg:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                id="mobile-menu-toggle"
                className="text-slate-700 hover:text-emerald-600 p-2 rounded-xl hover:bg-slate-50 transition-all border border-slate-100"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-100 bg-white shadow-xl animate-fade-in absolute w-full left-0">
            <div className="px-4 py-3 space-y-1.5">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`mobile-nav-tab-${item.id}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wide transition-all ${
                      isActive
                        ? "bg-emerald-600 text-white"
                        : "text-slate-600 hover:text-emerald-700 hover:bg-slate-50"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Responsive Body Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="transition-all duration-300">
          {activeTab === "find-court" && (
            <FindCourt
              courts={courts}
              onAddCourt={handleAddCourt}
              onSelectCourtForBooking={handleSelectCourtForBooking}
              bookings={bookings}
              onAddBooking={handleAddBooking}
            />
          )}

          {activeTab === "book" && (
            <BookCourt
              courts={courts}
              selectedCourt={selectedCourt}
              onSelectCourt={setSelectedCourt}
              bookings={bookings}
              onAddBooking={handleAddBooking}
              onCancelBooking={handleCancelBooking}
            />
          )}

          {activeTab === "find-players" && (
            <FindPlayers
              courts={courts}
              matches={matches}
              onAddMatch={handleAddMatch}
              onJoinMatch={handleJoinMatch}
            />
          )}
        </div>
      </main>

      {/* Humble footer */}
      <footer className="bg-slate-900 text-slate-400 py-10 mt-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600/20 text-emerald-400 p-2 rounded-lg border border-emerald-500/10">
              <Trophy className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-sm text-white tracking-tight">
              PADEL PAKISTAN
            </span>
          </div>
          <p className="text-xs text-slate-500 text-center md:text-right">
            &copy; 2026 Padel Pakistan. Connecting athletes across Lahore, Islamabad, Karachi & Rawalpindi.
          </p>
        </div>
      </footer>
    </div>
  );
}
