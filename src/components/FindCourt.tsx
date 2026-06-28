import React, { useState, useEffect } from "react";
import { Search, MapPin, Navigation, ExternalLink, Star, Phone, Dumbbell, Sparkles, Loader, CheckCircle, Clock, Calendar, X, User, AlertCircle } from "lucide-react";
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { Court, Booking } from "../types";
import { PAKISTAN_CITIES, MOCK_PLAYERS } from "../data";
import { filterCourts } from "../filters";

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  "";
const hasValidKey = Boolean(API_KEY) && API_KEY !== "YOUR_API_KEY";

interface FindCourtProps {
  courts: Court[];
  onAddCourt: (court: Court) => void;
  onSelectCourtForBooking: (court: Court) => void;
  bookings: Booking[];
  onAddBooking: (newBooking: Booking) => void;
}

export default function FindCourt({ courts, onAddCourt, onSelectCourtForBooking, bookings, onAddBooking }: FindCourtProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("Karachi");
  const [locationError, setLocationError] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isLocationOn, setIsLocationOn] = useState(false);

  // States for interactive booking modal
  const [selectedCourtForModal, setSelectedCourtForModal] = useState<Court | null>(null);
  const [selectedSlotForModal, setSelectedSlotForModal] = useState<string | null>(null);
  const [bookingName, setBookingName] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [bookingDate, setBookingDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [bookingSuccessMessage, setBookingSuccessMessage] = useState<string | null>(null);
  const [modalMatchType, setModalMatchType] = useState<"Singles" | "Doubles">("Doubles");

  // Helper to format 1-hour slots to standard ranges
  const formatOneHourRange = (slot: string) => {
    if (!slot) return "";
    if (slot.includes(" - ")) return slot;
    const parts = slot.split(":");
    const hour = parseInt(parts[0]);
    const minutes = parts[1] || "00";
    const nextHour = (hour + 1) % 24;
    return `${slot} - ${nextHour.toString().padStart(2, "0")}:${minutes}`;
  };

  // Helper to calculate pricing dynamically (Peak hours start from 17:00 onwards)
  const getCalculatedPrice = (court: Court, slot: string) => {
    if (!court.pricePeak || !court.priceOffPeak) return court.pricePerHour;
    const hour = parseInt(slot.split(":")[0]);
    if (hour >= 17 || hour < 8) {
      return court.pricePeak;
    }
    return court.priceOffPeak;
  };

  // Submit dynamic slot booking handler
  const handleModalBookingConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourtForModal || !selectedSlotForModal || !bookingName.trim() || !bookingPhone.trim()) return;

    const totalCost = getCalculatedPrice(selectedCourtForModal, selectedSlotForModal);
    const perPersonFee = modalMatchType === "Doubles" ? totalCost / 4 : totalCost / 2;

    const newBooking: Booking = {
      id: `booking-${Date.now()}`,
      courtId: selectedCourtForModal.id,
      courtName: selectedCourtForModal.name,
      date: bookingDate,
      timeSlot: formatOneHourRange(selectedSlotForModal),
      playerName: bookingName.trim(),
      contact: bookingPhone.trim(),
      status: "Confirmed",
      matchType: modalMatchType,
      totalCost,
      perPersonFee,
    };

    onAddBooking(newBooking);
    setBookingSuccessMessage(`Successfully booked ${formatOneHourRange(selectedSlotForModal)} at ${selectedCourtForModal.name}! Split share: Rs. ${perPersonFee.toLocaleString()} / player.`);
    setTimeout(() => {
      setBookingSuccessMessage(null);
      setShowConfirmationModal(false);
      setSelectedCourtForModal(null);
      setSelectedSlotForModal(null);
      setBookingName("");
      setBookingPhone("");
      setModalMatchType("Doubles");
    }, 3000);
  };

  // Toggle user geolocation
  const toggleLocation = () => {
    if (isLocationOn) {
      setIsLocationOn(false);
      setLatitude(null);
      setLongitude(null);
      setLocationError(null);
    } else {
      setIsLocationOn(true);
      if (!navigator.geolocation) {
        setLocationError("Geolocation is not supported by your browser.");
        setIsLocationOn(false);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude);
          setLongitude(position.coords.longitude);
          setLocationError(null);
        },
        (error) => {
          console.warn("Geolocation warning/permission-denied:", error);
          setLocationError("Permission denied or location unavailable.");
          setIsLocationOn(false);
        }
      );
    }
  };

  // Distance helper (Haversine formula in km)
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const getCourtDistance = (court: Court) => {
    if (latitude === null || longitude === null || !court.lat || !court.lng) return null;
    return getDistance(latitude, longitude, court.lat, court.lng);
  };

  // Filter and sort by distance if location is active
  const rawFilteredCourts = filterCourts(courts, false).filter((court) => {
    const matchesCity = selectedCity === "All" || court.city === selectedCity;
    const matchesSearch =
      court.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      court.address.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesCity && matchesSearch;
  });

  const filteredStaticCourts = rawFilteredCourts.map((court) => ({
    ...court,
    distance: getCourtDistance(court),
  }));

  if (latitude !== null && longitude !== null) {
    filteredStaticCourts.sort((a, b) => {
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });
  }

  return (
    <div id="find-courts-section" className="space-y-8">
      {/* Search Controls */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Query input */}
          <div className="md:col-span-6 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              id="court-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, landmark, or area..."
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-sm transition-all"
            />
          </div>

          {/* City select */}
          <div className="md:col-span-3 relative">
            <select
              id="city-filter"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-700 text-sm transition-all appearance-none cursor-pointer"
            >
              {PAKISTAN_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
              </svg>
            </div>
          </div>

          {/* Location Toggle Button */}
          <div className="md:col-span-3">
            <button
              type="button"
              id="location-toggle-btn"
              onClick={toggleLocation}
              className={`w-full font-bold py-3 px-4 rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer border ${
                isLocationOn
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 shadow-emerald-600/20"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
              }`}
            >
              <Navigation className={`w-4 h-4 ${isLocationOn ? "animate-pulse" : ""}`} />
              <span>Location: {isLocationOn ? "On" : "Off"}</span>
            </button>
          </div>
        </div>

        {locationError && (
          <div className="text-xs text-rose-600 flex items-center gap-1.5 px-1 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{locationError}</span>
          </div>
        )}
        {latitude && longitude && (
          <div className="text-xs text-emerald-700 bg-emerald-50/50 border border-emerald-100 px-3 py-2 rounded-xl flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
            <span className="font-medium">
              Location active: {latitude.toFixed(4)}, {longitude.toFixed(4)} — Showing closest clubs first.
            </span>
          </div>
        )}


      </div>

      {/* Browse Courts Section */}
      <div className="space-y-4">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800 font-sans">
              {`Padel Clubs in ${selectedCity}`}
            </h2>
            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {filteredStaticCourts.length} {filteredStaticCourts.length === 1 ? "club" : "clubs"} available
            </span>
          </div>

          {filteredStaticCourts.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-2xs space-y-2">
              <p className="text-slate-500 font-medium">No preloaded courts found matching your filter.</p>
              <p className="text-xs text-slate-400">Try changing your search keywords or select a different city filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStaticCourts.map((court) => (
                <div
                  key={court.id}
                  id={`court-card-${court.id}`}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-100 hover:border-emerald-300 hover:shadow-lg transition-all duration-300 flex flex-col group"
                >
                  {/* Court Image */}
                  <div className="relative h-44 bg-slate-100 overflow-hidden shrink-0">
                    <img
                      src={court.image}
                      alt={court.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs px-2 py-1 rounded-lg flex items-center gap-1 shadow-xs">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-bold text-slate-800">{court.rating}</span>
                    </div>
                    <div className="absolute bottom-3 left-3 bg-emerald-600/90 backdrop-blur-xs px-2.5 py-1 rounded-lg">
                      <span className="text-xs font-semibold text-white">{court.city}</span>
                    </div>
                  </div>

                  {/* Court Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div>
                        <h3 className="font-bold text-slate-800 text-sm group-hover:text-emerald-700 transition-colors line-clamp-1">
                          {court.name}
                        </h3>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {court.type && (
                            <span className="bg-slate-100 text-slate-700 text-[9px] font-bold px-1.5 py-0.5 rounded-md border border-slate-200">
                              {court.type}
                            </span>
                          )}
                          {(court as any).distance !== null && (court as any).distance !== undefined && (
                            <span className="bg-emerald-50 text-emerald-700 text-[9px] font-bold px-1.5 py-0.5 rounded-md border border-emerald-100 flex items-center gap-1">
                              <Navigation className="w-2.5 h-2.5 text-emerald-600 animate-pulse" />
                              {(court as any).distance.toFixed(1)} km away
                            </span>
                          )}
                          {court.secureFacilities && (
                            <span className="bg-rose-50 text-rose-700 text-[9px] font-bold px-1.5 py-0.5 rounded-md border border-rose-100 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block" />
                              Secure Setup
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-start gap-1 text-slate-500 text-[11px] pt-1 leading-tight">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{court.address}</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{court.contact}</span>
                      </div>
                    </div>

                    {/* Amenities */}
                    <div className="flex flex-wrap gap-1">
                      {court.amenities.slice(0, 3).map((amenity, index) => (
                        <span
                          key={index}
                          className="bg-slate-50 border border-slate-150 text-slate-600 text-[9px] font-medium px-1.5 py-0.5 rounded-md"
                        >
                          {amenity}
                        </span>
                      ))}
                      {court.amenities.length > 3 && (
                        <span className="bg-slate-50 border border-slate-150 text-slate-500 text-[9px] font-medium px-1.5 py-0.5 rounded-md">
                          +{court.amenities.length - 3} more
                        </span>
                      )}
                    </div>

                    {/* Available Slots */}
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5 text-slate-400" />
                        Instant Booking Slots
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {court.availableSlots?.map((slot) => {
                          const isBooked = bookings.some(
                            (b) => b.courtId === court.id && b.timeSlot.startsWith(slot)
                          );
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => {
                                if (!isBooked) {
                                  setSelectedCourtForModal(court);
                                  setSelectedSlotForModal(slot);
                                  setShowConfirmationModal(true);
                                }
                              }}
                              disabled={isBooked}
                              className={`py-1 px-1 rounded-lg text-[10px] font-bold transition-all text-center flex flex-col items-center justify-center border ${
                                isBooked
                                  ? "bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed"
                                  : "bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800 hover:border-emerald-400 shadow-3xs cursor-pointer"
                              }`}
                            >
                              <span>{formatOneHourRange(slot)}</span>
                              {isBooked ? (
                                <span className="text-[8px] uppercase font-black text-rose-500 scale-90">
                                  Booked
                                </span>
                              ) : (
                                <span className="text-[8px] uppercase font-black text-emerald-600 scale-90">
                                  Open
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Pricing and Booking Button */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-slate-400 text-[9px] block uppercase font-bold tracking-wider">
                          Price / Rate
                        </span>
                        {court.pricePeak && court.priceOffPeak ? (
                          <div className="flex flex-col">
                            <span className="text-emerald-700 font-extrabold text-xs leading-tight">
                              Rs. {court.pricePeak.toLocaleString()} <span className="text-slate-400 text-[8px] font-semibold uppercase">Peak</span>
                            </span>
                            <span className="text-slate-500 font-bold text-[10px] leading-tight">
                              Rs. {court.priceOffPeak.toLocaleString()} <span className="text-slate-400 text-[8px] font-semibold uppercase">Off</span>
                            </span>
                          </div>
                        ) : (
                          <span className="text-emerald-700 font-extrabold text-sm">
                            Rs. {court.pricePerHour.toLocaleString()}
                            <span className="text-slate-500 text-[10px] font-normal">/hr</span>
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => onSelectCourtForBooking(court)}
                        id={`book-now-btn-${court.id}`}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-1.5 px-3 rounded-xl text-xs transition-all shadow-sm cursor-pointer"
                      >
                        Book Court
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Booking Confirmation Modal */}
      {showConfirmationModal && selectedCourtForModal && selectedSlotForModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-emerald-500/20 p-1.5 rounded-lg border border-emerald-500/30">
                  <Clock className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base tracking-tight font-sans">
                    Confirm Slot Booking
                  </h3>
                  <span className="text-[10px] text-slate-300 font-bold block uppercase tracking-wide">
                    {selectedCourtForModal.name}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmationModal(false);
                  setSelectedCourtForModal(null);
                  setSelectedSlotForModal(null);
                }}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleModalBookingConfirm} className="p-6 space-y-4">
              {/* Success Notification */}
              {bookingSuccessMessage ? (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center gap-3 text-emerald-900">
                  <CheckCircle className="w-8 h-8 text-emerald-600 shrink-0" />
                  <div className="text-xs">
                    <p className="font-bold text-emerald-950">Match Slot Secured!</p>
                    <p className="text-emerald-700 font-medium">{bookingSuccessMessage}</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Selected details badge */}
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Date: <strong className="text-slate-900">{bookingDate}</strong></span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Time: <strong className="text-slate-900">{formatOneHourRange(selectedSlotForModal)}</strong></span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">Club: <strong className="text-slate-900">{selectedCourtForModal.name}</strong></span>
                    </div>
                  </div>

                  {/* Input form */}
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">
                        Full Name
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <User className="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          required
                          value={bookingName}
                          onChange={(e) => setBookingName(e.target.value)}
                          placeholder="E.g. Ibrahim Dar"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">
                        Contact Number
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Phone className="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="tel"
                          required
                          value={bookingPhone}
                          onChange={(e) => setBookingPhone(e.target.value)}
                          placeholder="E.g. +92 300 1234567"
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Match Format & Cost Splitting */}
                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 space-y-2.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide block">
                      Match Format & Cost Splitting
                    </span>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setModalMatchType("Doubles")}
                        className={`py-1.5 px-1 rounded-lg border text-center transition-all flex flex-col items-center justify-center ${
                          modalMatchType === "Doubles"
                            ? "bg-white border-emerald-500 text-emerald-950 ring-1 ring-emerald-500"
                            : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-500"
                        }`}
                      >
                        <span className="text-[11px] font-bold">Doubles Match</span>
                        <span className="text-[9px] text-slate-400">Split by 4 players</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalMatchType("Singles")}
                        className={`py-1.5 px-1 rounded-lg border text-center transition-all flex flex-col items-center justify-center ${
                          modalMatchType === "Singles"
                            ? "bg-white border-emerald-500 text-emerald-950 ring-1 ring-emerald-500"
                            : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-500"
                        }`}
                      >
                        <span className="text-[11px] font-bold">Singles Match</span>
                        <span className="text-[9px] text-slate-400">Split by 2 players</span>
                      </button>
                    </div>

                    {/* Cost Preview split calculation */}
                    {(() => {
                      const total = getCalculatedPrice(selectedCourtForModal, selectedSlotForModal);
                      const share = modalMatchType === "Doubles" ? total / 4 : total / 2;
                      return (
                        <div className="bg-white p-2.5 rounded-lg border border-emerald-100 flex items-center justify-between text-xs">
                          <div>
                            <span className="text-slate-500 font-medium text-[10px]">Total: Rs. {total.toLocaleString()}</span>
                            <p className="text-[8px] text-slate-400 font-medium leading-none">PPL Match Lobby Rule Applies</p>
                          </div>
                          <div className="text-right">
                            <span className="text-[8px] text-slate-400 block uppercase font-bold leading-none">Your Share</span>
                            <span className="text-xs font-black text-emerald-600">Rs. {share.toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Trigger buttons */}
                  <div className="pt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowConfirmationModal(false);
                        setSelectedCourtForModal(null);
                        setSelectedSlotForModal(null);
                      }}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-2.5 rounded-xl text-xs transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition-colors shadow-sm"
                    >
                      Confirm Booking
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface GoogleMapSearchControllerProps {
  onAddCourt: (court: Court) => void;
  courts: Court[];
  onSelectCourtForBooking: (court: Court) => void;
  onSelectCourtForModal: (court: Court) => void;
  onSelectSlotForModal: (slot: string) => void;
  onShowConfirmationModal: (show: boolean) => void;
  selectedCity: string;
}

function GoogleMapSearchController({
  onAddCourt,
  courts,
  onSelectCourtForBooking,
  onSelectCourtForModal,
  onSelectSlotForModal,
  onShowConfirmationModal,
  selectedCity,
}: GoogleMapSearchControllerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary("places");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [googlePlaces, setGooglePlaces] = useState<any[]>([]);
  const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Pan to selected city when it changes
  useEffect(() => {
    if (!map) return;
    const cityCoords: { [key: string]: { lat: number; lng: number } } = {
      Islamabad: { lat: 33.6844, lng: 73.0479 },
      Lahore: { lat: 31.5204, lng: 74.3587 },
      Karachi: { lat: 24.8607, lng: 67.0011 },
      Rawalpindi: { lat: 33.5651, lng: 73.0169 },
      Peshawar: { lat: 34.0151, lng: 71.5249 },
      Faisalabad: { lat: 31.4504, lng: 73.1350 },
      Sialkot: { lat: 32.4972, lng: 74.5361 },
      Gujranwala: { lat: 32.1877, lng: 74.1945 },
      Multan: { lat: 30.1575, lng: 71.5249 },
    };

    if (selectedCity !== "All" && cityCoords[selectedCity]) {
      map.panTo(cityCoords[selectedCity]);
      map.setZoom(12);
    }
  }, [map, selectedCity]);

  const handleGoogleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placesLib || !query.trim()) return;
    setSearching(true);
    setSuccessMessage(null);
    try {
      // Find real-world Padel courts in Pakistan using the new Places API
      const { places } = await placesLib.Place.searchByText({
        textQuery: `${query} padel Pakistan`,
        fields: ["displayName", "location", "formattedAddress", "rating", "id", "photos", "internationalPhoneNumber"],
        locationBias: map?.getCenter() || { lat: 31.5204, lng: 74.3587 },
        maxResultCount: 8,
      });

      setGooglePlaces(places || []);
      if (places && places.length > 0 && places[0].location) {
        map?.panTo(places[0].location);
        map?.setZoom(12);
      }
    } catch (err) {
      console.error("Google Places search error:", err);
    } finally {
      setSearching(false);
    }
  };

  const handleAddPlaceToPortal = (place: any) => {
    const isAlreadyAdded = courts.some(
      (c) => c.id === `gmp-${place.id}` || c.name.toLowerCase() === place.displayName?.toLowerCase()
    );
    if (isAlreadyAdded) {
      setSuccessMessage(`"${place.displayName}" is already a registered portal club!`);
      return;
    }

    let detectedCity = "Islamabad";
    const address = place.formattedAddress || "";
    for (const city of PAKISTAN_CITIES) {
      if (address.toLowerCase().includes(city.toLowerCase())) {
        detectedCity = city;
        break;
      }
    }

    // Capture place photos with getURI as per CF12
    let imageUrl = "https://images.unsplash.com/photo-1592919505780-303950717480?auto=format&fit=crop&q=80&w=800";
    if (place.photos && place.photos.length > 0) {
      try {
        imageUrl = place.photos[0].getURI({ maxWidth: 600 });
      } catch (err) {
        console.warn("getURI failed, using default fallback photo:", err);
      }
    }

    const newCourt: Court = {
      id: `gmp-${place.id}`,
      name: place.displayName || "Google Maps Padel Club",
      city: detectedCity,
      address: place.formattedAddress || "Pakistan",
      rating: place.rating || 4.5,
      image: imageUrl,
      pricePerHour: 5500,
      courtsCount: 3,
      contact: place.internationalPhoneNumber || "+92 300 1234567",
      amenities: ["Google Maps Verified", "Equipment Rental", "Showers", "Floodlights"],
      type: "Outdoor",
      secureFacilities: true,
      privateFemaleLockerRooms: true,
      availableSlots: ["17:00", "18:00", "19:00", "20:00", "21:00"],
      lat: place.location?.lat ? (typeof place.location.lat === "function" ? place.location.lat() : place.location.lat) : undefined,
      lng: place.location?.lng ? (typeof place.location.lng === "function" ? place.location.lng() : place.location.lng) : undefined,
    };

    onAddCourt(newCourt);
    setSuccessMessage(`Successfully added "${place.displayName}" to the Padel Pakistan portal database!`);
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return (
    <>
      {/* Map overlays: we place search box inside InfoWindow-style overlay panel on the map area */}
      <div className="absolute top-3 left-3 right-3 z-10 max-w-sm md:max-w-md pointer-events-auto bg-white/95 backdrop-blur-md p-3 rounded-xl shadow-lg border border-slate-200 space-y-2.5">
        <form onSubmit={handleGoogleSearch} className="flex gap-1.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Google Maps for Padel clubs..."
            className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1.5 focus:ring-emerald-500 text-xs text-slate-800 font-medium"
          />
          <button
            type="submit"
            disabled={searching}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1 shrink-0 disabled:opacity-50 cursor-pointer"
          >
            {searching ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Search</span>
          </button>
        </form>

        {successMessage && (
          <div className="bg-emerald-50 text-emerald-800 p-2 rounded-lg border border-emerald-150 text-[10px] font-bold leading-tight">
            {successMessage}
          </div>
        )}

        {/* List searched places */}
        {googlePlaces.length > 0 && (
          <div className="space-y-1.5 max-h-[160px] overflow-y-auto pt-1 border-t border-slate-100">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
              Google Maps Search Results ({googlePlaces.length})
            </span>
            <div className="space-y-1">
              {googlePlaces.map((place) => {
                const isAdded = courts.some(
                  (c) => c.id === `gmp-${place.id}` || c.name.toLowerCase() === place.displayName?.toLowerCase()
                );
                return (
                  <div
                    key={place.id}
                    className="p-2 bg-slate-50 hover:bg-slate-100/75 rounded-lg border border-slate-150 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    onClick={() => {
                      if (place.location) {
                        map?.panTo(place.location);
                        setActiveMarkerId(`gmp-${place.id}`);
                      }
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-[11px] text-slate-800 truncate">{place.displayName}</h4>
                      <p className="text-[9px] text-slate-500 truncate leading-none mt-0.5">{place.formattedAddress}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddPlaceToPortal(place);
                      }}
                      disabled={isAdded}
                      className={`px-2 py-1 rounded-md text-[9px] font-bold transition-all shrink-0 ${
                        isAdded
                          ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                          : "bg-emerald-100 hover:bg-emerald-200 text-emerald-900"
                      }`}
                    >
                      {isAdded ? "Added" : "+ Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Render All Registered Active Portal Courts as Green Markers */}
      {courts.map((court) => {
        if (!court.lat || !court.lng) return null;
        const isOpen = activeMarkerId === court.id;
        return (
          <React.Fragment key={court.id}>
            <AdvancedMarker
              position={{ lat: court.lat, lng: court.lng }}
              onClick={() => setActiveMarkerId(isOpen ? null : court.id)}
            >
              <Pin background="#10b981" glyphColor="#fff" borderColor="#047857" scale={1.1} />
            </AdvancedMarker>
            {isOpen && (
              <InfoWindow
                position={{ lat: court.lat, lng: court.lng }}
                onCloseClick={() => setActiveMarkerId(null)}
              >
                <div className="p-1.5 space-y-1.5 max-w-[200px] text-left">
                  <span className="text-[8px] bg-emerald-50 text-emerald-800 px-1 py-0.5 rounded font-extrabold uppercase leading-none border border-emerald-100">
                    Active Portal Club
                  </span>
                  <h4 className="font-bold text-xs text-slate-900 leading-tight">{court.name}</h4>
                  <p className="text-[9px] text-slate-500 line-clamp-2 leading-tight">{court.address}</p>
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span className="text-[10px] font-bold text-slate-800">{court.rating}</span>
                  </div>
                  <div className="pt-1.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectCourtForBooking(court)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1 px-1.5 rounded-md text-[9px] transition-colors cursor-pointer"
                    >
                      Book Slot
                    </button>
                    {court.availableSlots && court.availableSlots.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCourtForModal(court);
                          onSelectSlotForModal(court.availableSlots![0]);
                          onShowConfirmationModal(true);
                          setActiveMarkerId(null);
                        }}
                        className="flex-1 bg-slate-150 hover:bg-slate-200 text-slate-700 font-bold py-1 px-1.5 rounded-md text-[9px] transition-colors cursor-pointer border border-slate-200"
                      >
                        Instant Book
                      </button>
                    )}
                  </div>
                </div>
              </InfoWindow>
            )}
          </React.Fragment>
        );
      })}

      {/* Render Google Maps Places Search Results as Blue Markers */}
      {googlePlaces.map((place) => {
        const placeLat = place.location?.lat ? (typeof place.location.lat === "function" ? place.location.lat() : place.location.lat) : null;
        const placeLng = place.location?.lng ? (typeof place.location.lng === "function" ? place.location.lng() : place.location.lng) : null;
        if (!placeLat || !placeLng) return null;

        const markerId = `gmp-${place.id}`;
        const isOpen = activeMarkerId === markerId;
        const isAdded = courts.some(
          (c) => c.id === markerId || c.name.toLowerCase() === place.displayName?.toLowerCase()
        );

        return (
          <React.Fragment key={markerId}>
            <AdvancedMarker
              position={{ lat: placeLat, lng: placeLng }}
              onClick={() => setActiveMarkerId(isOpen ? null : markerId)}
            >
              <Pin background="#3b82f6" glyphColor="#fff" borderColor="#1d4ed8" scale={1.1} />
            </AdvancedMarker>
            {isOpen && (
              <InfoWindow
                position={{ lat: placeLat, lng: placeLng }}
                onCloseClick={() => setActiveMarkerId(null)}
              >
                <div className="p-1.5 space-y-1.5 max-w-[200px] text-left">
                  <span className="text-[8px] bg-blue-50 text-blue-800 px-1 py-0.5 rounded font-extrabold uppercase leading-none border border-blue-100">
                    Google Maps Match
                  </span>
                  <h4 className="font-bold text-xs text-slate-900 leading-tight">{place.displayName}</h4>
                  <p className="text-[9px] text-slate-500 line-clamp-2 leading-tight">{place.formattedAddress}</p>
                  <button
                    type="button"
                    onClick={() => handleAddPlaceToPortal(place)}
                    disabled={isAdded}
                    className={`w-full font-bold py-1.5 px-2 rounded-md text-[10px] transition-all cursor-pointer ${
                      isAdded
                        ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-3xs"
                    }`}
                  >
                    {isAdded ? "Already Added to Portal" : "+ Add to Portal"}
                  </button>
                </div>
              </InfoWindow>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
}

