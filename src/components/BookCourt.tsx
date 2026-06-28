import React, { useState, useEffect } from "react";
import { Calendar, Clock, User, Phone, CheckCircle, Ticket, Trash2, ShieldCheck, AlertCircle } from "lucide-react";
import { Court, Booking } from "../types";
import { TIME_SLOTS } from "../data";

interface BookCourtProps {
  courts: Court[];
  selectedCourt: Court | null;
  onSelectCourt: (court: Court | null) => void;
  bookings: Booking[];
  onAddBooking: (booking: Booking) => void;
  onCancelBooking: (id: string) => void;
}

export default function BookCourt({
  courts,
  selectedCourt,
  onSelectCourt,
  bookings,
  onAddBooking,
  onCancelBooking,
}: BookCourtProps) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[6]); // Defaults to 17:00 - 18:00 (popular slot)
  const [p1Name, setP1Name] = useState("");
  const [p1Contact, setP1Contact] = useState("");
  const [p2Name, setP2Name] = useState("");
  const [p2Contact, setP2Contact] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [newBookingId, setNewBookingId] = useState<string | null>(null);
  const [matchType, setMatchType] = useState<"Singles" | "Doubles">("Doubles");

  // Helper to format 1-hour slots to standard 1h slot ranges
  const formatSlot = (slot: string) => {
    if (slot.includes(" - ")) return slot;
    const parts = slot.split(":");
    const hour = parseInt(parts[0]);
    const minutes = parts[1] || "00";
    const nextHour = (hour + 1) % 24;
    return `${slot} - ${nextHour.toString().padStart(2, "0")}:${minutes}`;
  };

  // Get dynamic slots for selected court
  const getSlotsForCourt = (court: Court | null) => {
    if (!court || !court.availableSlots || court.availableSlots.length === 0) {
      return TIME_SLOTS;
    }
    return court.availableSlots.map(formatSlot);
  };

  // Keep time slot aligned on court change
  useEffect(() => {
    if (selectedCourt) {
      const slots = getSlotsForCourt(selectedCourt);
      if (!slots.includes(timeSlot)) {
        setTimeSlot(slots[0]);
      }
    }
  }, [selectedCourt]);

  // Helper to calculate pricing dynamically (Peak hours start from 17:00 onwards)
  const getCalculatedPrice = (court: Court, slot: string) => {
    if (!court.pricePeak || !court.priceOffPeak) return court.pricePerHour;
    const hour = parseInt(slot.split(":")[0]);
    if (hour >= 17 || hour < 8) {
      return court.pricePeak;
    }
    return court.priceOffPeak;
  };

  // Generate date options (next 7 days)
  const dateOptions = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourt) return;
    if (!p1Name.trim() || !p1Contact.trim() || !p2Name.trim() || !p2Contact.trim()) return;

    const totalCost = getCalculatedPrice(selectedCourt, timeSlot);
    const perPersonFee = matchType === "Doubles" ? totalCost / 4 : totalCost / 2;

    const newBooking: Booking = {
      id: `booking-${Date.now()}`,
      courtId: selectedCourt.id,
      courtName: selectedCourt.name,
      date,
      timeSlot,
      playerName: `${p1Name} vs ${p2Name}`,
      contact: `${p1Contact}, ${p2Contact}`,
      status: "Confirmed",
      matchType,
      totalCost,
      perPersonFee,
    };

    onAddBooking(newBooking);
    setNewBookingId(newBooking.id);
    setShowSuccess(true);

    // Reset fields
    setP1Name("");
    setP1Contact("");
    setP2Name("");
    setP2Contact("");
  };

  const getCourtById = (id: string) => courts.find((c) => c.id === id);

  return (
    <div id="booking-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Booking Form Card (7 cols) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-2xl font-bold text-slate-800 font-sans flex items-center gap-2">
            <Ticket className="text-emerald-600" />
            <span>Book Padel Court Slot</span>
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Reserve your court in Karachi, Lahore, or Islamabad. Safe slots & immediate confirm.
          </p>
        </div>

        {showSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-4 animate-fade-in">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle className="h-6 w-6 text-emerald-600" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">Booking Confirmed!</h3>
              <p className="text-sm text-slate-600">
                Your reservation at <span className="font-semibold text-emerald-800">{selectedCourt?.name}</span> is secured.
              </p>
            </div>

            {/* Simulated Booking Ticket */}
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-xl p-4 text-left space-y-2.5 max-w-sm mx-auto font-mono text-xs text-slate-700 relative">
              <div className="absolute top-1/2 -left-2 w-4 h-4 bg-emerald-50 border-r border-slate-200 rounded-full -translate-y-1/2"></div>
              <div className="absolute top-1/2 -right-2 w-4 h-4 bg-emerald-50 border-l border-slate-200 rounded-full -translate-y-1/2"></div>
              <div className="flex justify-between font-bold border-b border-slate-100 pb-2">
                <span>PADEL PAKISTAN</span>
                <span className="text-emerald-600">#{newBookingId?.split("-")[1]}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">Court</span>
                  <span className="font-bold truncate text-slate-800">{selectedCourt?.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">City</span>
                  <span className="font-bold text-slate-800">{selectedCourt?.city}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">Date</span>
                  <span className="font-bold text-slate-800">{date}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">Time</span>
                  <span className="font-bold text-slate-800">{timeSlot}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">Format</span>
                  <span className="font-bold text-slate-800">{matchType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] uppercase">Per Player</span>
                  <span className="font-extrabold text-emerald-600">
                    Rs. {selectedCourt ? (matchType === "Doubles" ? getCalculatedPrice(selectedCourt, timeSlot) / 4 : getCalculatedPrice(selectedCourt, timeSlot) / 2).toLocaleString() : 0}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => {
                  setShowSuccess(false);
                  setNewBookingId(null);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-5 rounded-xl text-sm transition-all"
              >
                Book Another Slot
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Court selection */}
            <div className="space-y-2">
              <label htmlFor="court-selector" className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                1. Select Padel Club
              </label>
              <select
                id="court-selector"
                value={selectedCourt ? selectedCourt.id : ""}
                onChange={(e) => {
                  const court = courts.find((c) => c.id === e.target.value);
                  onSelectCourt(court || null);
                  if (court) {
                    const slots = getSlotsForCourt(court);
                    setTimeSlot(slots[0]);
                  }
                }}
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-sm transition-all"
              >
                <option value="" disabled>
                  -- Select a court --
                </option>
                {courts.map((court) => (
                  <option key={court.id} value={court.id}>
                    {court.name} - {court.city} ({court.pricePeak && court.priceOffPeak ? `Rs. ${court.priceOffPeak}-${court.pricePeak}` : `Rs. ${court.pricePerHour}`}/hr)
                  </option>
                ))}
              </select>
            </div>

            {selectedCourt && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Address</span>
                  <span className="text-xs text-slate-700 line-clamp-1">{selectedCourt.address}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block uppercase">Contact</span>
                  <span className="text-xs text-slate-700">{selectedCourt.contact}</span>
                </div>
              </div>
            )}

            {/* 2. Date & Time Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="booking-date" className="text-xs font-bold text-slate-700 uppercase tracking-wider block flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>2. Pick Date</span>
                </label>
                <select
                  id="booking-date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-sm transition-all appearance-none cursor-pointer"
                >
                  {dateOptions.map((opt) => {
                    const formattedDate = new Date(opt).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    });
                    return (
                      <option key={opt} value={opt}>
                        {formattedDate} {opt === new Date().toISOString().split("T")[0] ? "(Today)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="booking-time" className="text-xs font-bold text-slate-700 uppercase tracking-wider block flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>3. Time Slot (1h)</span>
                </label>
                <select
                  id="booking-time"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-sm transition-all appearance-none cursor-pointer"
                >
                  {getSlotsForCourt(selectedCourt).map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Player Information */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                4. {matchType === "Singles" ? "Players Details" : "Teams Details"}
              </span>

              {/* Player/Team 1 */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase">
                  <User className="w-3.5 h-3.5" />
                  <span>{matchType === "Singles" ? "Player 1" : "Team 1"}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="p1-name-input" className="text-xs text-slate-500 font-medium block">
                      {matchType === "Singles" ? "Player 1 Name" : "Team 1 Name / Captain"}
                    </label>
                    <input
                      type="text"
                      id="p1-name-input"
                      value={p1Name}
                      onChange={(e) => setP1Name(e.target.value)}
                      placeholder="e.g. Ibrahim Dar"
                      required
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 text-sm transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="p1-contact-input" className="text-xs text-slate-500 font-medium block">
                      {matchType === "Singles" ? "Player 1 Contact" : "Team 1 Contact"}
                    </label>
                    <input
                      type="tel"
                      id="p1-contact-input"
                      value={p1Contact}
                      onChange={(e) => setP1Contact(e.target.value)}
                      placeholder="e.g. 0321-1234567"
                      required
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 text-sm transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Player/Team 2 */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-600 uppercase">
                  <User className="w-3.5 h-3.5" />
                  <span>{matchType === "Singles" ? "Player 2" : "Team 2"}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="p2-name-input" className="text-xs text-slate-500 font-medium block">
                      {matchType === "Singles" ? "Player 2 Name" : "Team 2 Name / Captain"}
                    </label>
                    <input
                      type="text"
                      id="p2-name-input"
                      value={p2Name}
                      onChange={(e) => setP2Name(e.target.value)}
                      placeholder="e.g. Hassan Ahmed"
                      required
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 text-sm transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="p2-contact-input" className="text-xs text-slate-500 font-medium block">
                      {matchType === "Singles" ? "Player 2 Contact" : "Team 2 Contact"}
                    </label>
                    <input
                      type="tel"
                      id="p2-contact-input"
                      value={p2Contact}
                      onChange={(e) => setP2Contact(e.target.value)}
                      placeholder="e.g. 0300-9876543"
                      required
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 text-sm transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Match Format & Cost Splitting */}
            {selectedCourt && (
              <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 space-y-3">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Match Format & Cost Splitting
                </span>
                
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMatchType("Doubles")}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      matchType === "Doubles"
                        ? "bg-white border-emerald-500 text-emerald-950 shadow-3xs ring-1 ring-emerald-500"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    <span className="text-xs font-bold">Doubles Match</span>
                    <span className="text-[10px] text-slate-500">Split by 4 players</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMatchType("Singles")}
                    className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      matchType === "Singles"
                        ? "bg-white border-emerald-500 text-emerald-950 shadow-3xs ring-1 ring-emerald-500"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    <span className="text-xs font-bold">Singles Match</span>
                    <span className="text-[10px] text-slate-500">Split by 2 players</span>
                  </button>
                </div>

                {/* Live Cost Split Calculation */}
                {(() => {
                  const total = getCalculatedPrice(selectedCourt, timeSlot);
                  const share = matchType === "Doubles" ? total / 4 : total / 2;
                  return (
                    <div className="bg-white p-3 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-500 font-medium">Total: Rs. {total.toLocaleString()}</span>
                        <p className="text-[10px] text-slate-400 font-medium">PPL Match Lobby Rule Applies</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">Per Player Share</span>
                        <span className="text-base font-black text-emerald-600">Rs. {share.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Secure Booking Notice */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 space-y-0.5">
                <span className="font-bold text-slate-800 block">Instant Offline Confirmation</span>
                <p>Slots are locked immediately on Padel Pakistan. Show your booking card at the reception counter of the club to confirm & play.</p>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              id="confirm-booking-btn"
              disabled={!selectedCourt}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Confirm Match Slot Reservation</span>
            </button>
          </form>
        )}
      </div>

      {/* Your Bookings List (5 cols) */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-sm relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 text-slate-800 opacity-20 pointer-events-none">
            <Ticket size={120} />
          </div>
          <div className="relative z-10">
            <h3 className="font-extrabold text-lg text-white">Your Bookings Card</h3>
            <p className="text-xs text-slate-400 mt-1">
              Easily manage or track your reserved slots at all top-tier clubs in Islamabad, Lahore, & Karachi.
            </p>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-3xs space-y-3">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-50 border border-slate-100">
              <AlertCircle className="h-5 w-5 text-slate-400" />
            </div>
            <div className="space-y-1">
              <p className="text-slate-600 text-xs font-semibold">No Reserved Slots Yet</p>
              <p className="text-[11px] text-slate-400">
                Choose a court from the finder or selector and confirm a slot to show active tickets here!
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {bookings.map((booking) => {
              const courtData = getCourtById(booking.courtId);
              return (
                <div
                  key={booking.id}
                  id={`booking-card-${booking.id}`}
                  className="bg-white p-4 rounded-xl border border-slate-200 hover:border-emerald-300 transition-all flex justify-between gap-4 shadow-3xs"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-50 text-emerald-700 text-[9px] font-bold px-2 py-0.5 rounded-full">
                        {booking.status}
                      </span>
                      {courtData && (
                        <span className="text-[10px] text-slate-400 font-medium">
                          {courtData.city}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{booking.courtName}</h4>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pt-1.5 text-[11px] text-slate-500 font-mono">
                      <div>
                        <span className="text-slate-400 block text-[9px] font-sans">Date:</span>
                        <span className="font-medium text-slate-700">{booking.date}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-sans">Time:</span>
                        <span className="font-medium text-slate-700">{booking.timeSlot}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-sans">Format:</span>
                        <span className="font-semibold text-slate-700">{booking.matchType || "Doubles"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[9px] font-sans">Per Player:</span>
                        <span className="font-extrabold text-emerald-600">
                          Rs. {booking.perPersonFee?.toLocaleString() || (courtData ? (getCalculatedPrice(courtData, booking.timeSlot) / 4).toLocaleString() : "0")}
                        </span>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-slate-50 mt-1">
                        <span className="text-slate-400 block text-[9px] font-sans">Player:</span>
                        <span className="font-medium text-slate-800">{booking.playerName} ({booking.contact})</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between items-end shrink-0">
                    <button
                      onClick={() => onCancelBooking(booking.id)}
                      id={`cancel-booking-btn-${booking.id}`}
                      title="Cancel Booking"
                      className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-slate-50 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {courtData && (
                      <div className="text-right">
                        <span className="text-[9px] font-sans text-slate-400 block">Total Rate</span>
                        <span className="text-xs font-black text-slate-700 font-mono">
                          Rs. {booking.totalCost?.toLocaleString() || getCalculatedPrice(courtData, booking.timeSlot).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
