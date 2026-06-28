import React, { useState } from "react";
import { Users, Plus, UserPlus, Filter, MapPin, Calendar, Clock, Phone, AlertCircle, Check, HelpCircle, Trophy, ShieldCheck, Star } from "lucide-react";
import { MatchRequest, Player, Court } from "../types";
import { TIME_SLOTS, PAKISTAN_CITIES, MOCK_PLAYERS } from "../data";
import { filterMatchmaking } from "../filters";

interface FindPlayersProps {
  courts: Court[];
  matches: MatchRequest[];
  onAddMatch: (match: MatchRequest) => void;
  onJoinMatch: (id: string, playerJoinedName: string) => void;
}

export default function FindPlayers({ courts, matches, onAddMatch, onJoinMatch }: FindPlayersProps) {
  const [viewMode, setViewMode] = useState<"matches" | "players">("matches");
  const [filterCity, setFilterCity] = useState("All");
  const [filterLevel, setFilterLevel] = useState("All");
  const [femaleOnlyToggle, setFemaleOnlyToggle] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form states
  const [playerName, setPlayerName] = useState("");
  const [skillLevel, setSkillLevel] = useState<MatchRequest["skillLevel"]>("Intermediate");
  const [city, setCity] = useState("Lahore");
  const [courtName, setCourtName] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[5]);
  const [spotsNeeded, setSpotsNeeded] = useState(2);
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");
  const [formIsFemaleOnly, setFormIsFemaleOnly] = useState(false);

  // Join match state
  const [joiningMatchId, setJoiningMatchId] = useState<string | null>(null);
  const [joinerName, setJoinerName] = useState("");

  const handleAddMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !contact.trim() || !courtName.trim()) return;

    const newMatch: MatchRequest = {
      id: `match-${Date.now()}`,
      playerName,
      skillLevel,
      city,
      courtName,
      date,
      timeSlot,
      spotsNeeded,
      spotsFilled: 0,
      contact,
      notes: notes.trim() || undefined,
      joinedPlayers: [],
      pplCategory: formIsFemaleOnly ? "Women's" : undefined,
      isFemaleOnly: formIsFemaleOnly,
    };

    onAddMatch(newMatch);
    setShowAddForm(false);

    // Reset Form
    setPlayerName("");
    setContact("");
    setCourtName("");
    setNotes("");
    setFormIsFemaleOnly(false);
  };

  const triggerJoinMatch = (matchId: string) => {
    setJoiningMatchId(matchId);
    setJoinerName("");
  };

  const submitJoinMatch = (e: React.FormEvent, matchId: string) => {
    e.preventDefault();
    if (!joinerName.trim()) return;

    onJoinMatch(matchId, joinerName.trim());
    setJoiningMatchId(null);
    setJoinerName("");
  };

  // Filter matches using the helper function
  const filteredMatches = filterMatchmaking(matches, femaleOnlyToggle).filter((match) => {
    const matchesCity = filterCity === "All" || match.city === filterCity;
    const matchesLevel = filterLevel === "All" || match.skillLevel === filterLevel;
    return matchesCity && matchesLevel;
  });

  const getSkillBadgeColor = (level: MatchRequest["skillLevel"]) => {
    switch (level) {
      case "Beginner":
        return "bg-green-50 text-green-700 border-green-200";
      case "Intermediate":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "Advanced":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Professional":
        return "bg-purple-50 text-purple-700 border-purple-200";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const getFIPRatingLabel = (level: MatchRequest["skillLevel"]) => {
    switch (level) {
      case "Beginner":
        return "FIP 1.0 - 2.5 • PPL Bronze";
      case "Intermediate":
        return "FIP 3.0 - 4.5 • PPL Silver";
      case "Advanced":
        return "FIP 5.0 - 5.5 • PPL Gold";
      case "Professional":
        return "FIP 6.0+ • PPL Platinum";
      default:
        return "";
    }
  };

  return (
    <div id="matchmaking-section" className="space-y-6">
      {/* Intro Stats Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-emerald-600 animate-pulse" />
            <span className="text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-100">
              PPL Pakistan Pro Tier
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-800 font-sans tracking-tight">
            Padel Pakistan Matchmaking Deck & Lobby
          </h2>
          <p className="text-xs text-slate-500">
            Browse open match calls, coordinate shared courts, or scout verified players categorized by FIP/PPL rankings.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl self-stretch md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("matches")}
            className={`flex-1 md:flex-none text-center font-bold px-4 py-2 rounded-lg text-xs transition-all ${
              viewMode === "matches"
                ? "bg-white text-slate-900 shadow-3xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Match Calls ({matches.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode("players")}
            className={`flex-1 md:flex-none text-center font-bold px-4 py-2 rounded-lg text-xs transition-all ${
              viewMode === "players"
                ? "bg-white text-slate-900 shadow-3xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            PPL Players Directory ({MOCK_PLAYERS.length})
          </button>
        </div>
      </div>

      {/* Action panel for match calls */}
      {viewMode === "matches" && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            id="toggle-add-match-btn"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition-all shadow-sm flex items-center gap-1.5 shrink-0"
          >
            {showAddForm ? (
              <>Close Form</>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Create Match Request</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* New Match Request Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddMatch}
          id="add-match-form"
          className="bg-white border-2 border-emerald-500/20 p-6 rounded-2xl shadow-md space-y-5 animate-fade-in"
        >
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">
              Publish Your Match Call
            </h3>
            <p className="text-xs text-slate-500">Fill in details so players in Pakistan can connect with you via WhatsApp.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {/* Host Name */}
            <div className="space-y-1.5">
              <label htmlFor="host-name-input" className="text-xs text-slate-600 font-medium block">
                Host Player Name
              </label>
              <input
                type="text"
                id="host-name-input"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="e.g. Zayn Khan"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all"
              />
            </div>

            {/* Skill Level */}
            <div className="space-y-1.5">
              <label htmlFor="host-skill-select" className="text-xs text-slate-600 font-medium block">
                Required Skill Level
              </label>
              <select
                id="host-skill-select"
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as MatchRequest["skillLevel"])}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all cursor-pointer"
              >
                <option value="Beginner">Beginner (Level 1-2)</option>
                <option value="Intermediate">Intermediate (Level 3-4)</option>
                <option value="Advanced">Advanced (Level 5-6)</option>
                <option value="Professional">Professional (Level 7+)</option>
              </select>
            </div>

            {/* Contact */}
            <div className="space-y-1.5">
              <label htmlFor="host-contact-input" className="text-xs text-slate-600 font-medium block">
                WhatsApp Contact
              </label>
              <input
                type="text"
                id="host-contact-input"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="e.g. 0321-1112233"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all"
              />
            </div>

            {/* City */}
            <div className="space-y-1.5">
              <label htmlFor="host-city-select" className="text-xs text-slate-600 font-medium block">
                City
              </label>
              <select
                id="host-city-select"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all cursor-pointer"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Court Name */}
            <div className="space-y-1.5">
              <label htmlFor="host-court-input" className="text-xs text-slate-600 font-medium block">
                Court/Venue Name
              </label>
              <input
                type="text"
                id="host-court-input"
                value={courtName}
                onChange={(e) => setCourtName(e.target.value)}
                placeholder="e.g. Padel Arena Phase 5"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all"
              />
            </div>

            {/* Spots Needed */}
            <div className="space-y-1.5">
              <label htmlFor="host-spots-select" className="text-xs text-slate-600 font-medium block">
                Spots Open
              </label>
              <select
                id="host-spots-select"
                value={spotsNeeded}
                onChange={(e) => setSpotsNeeded(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all cursor-pointer"
              >
                <option value={1}>1 Player</option>
                <option value={2}>2 Players (Needs a team)</option>
                <option value={3}>3 Players (Solo host)</option>
              </select>
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <label htmlFor="host-date-input" className="text-xs text-slate-600 font-medium block">
                Match Date
              </label>
              <input
                type="date"
                id="host-date-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all"
              />
            </div>

            {/* Time Slot */}
            <div className="space-y-1.5">
              <label htmlFor="host-time-select" className="text-xs text-slate-600 font-medium block">
                Time Slot
              </label>
              <select
                id="host-time-select"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all cursor-pointer"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            {/* Is Female Only Toggle */}
            <div className="space-y-1.5 flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formIsFemaleOnly}
                  onChange={(e) => setFormIsFemaleOnly(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 accent-emerald-600"
                />
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Mark as Female-Only Match</span>
                </span>
              </label>
            </div>

            {/* Notes */}
            <div className="space-y-1.5 md:col-span-3">
              <label htmlFor="host-notes-input" className="text-xs text-slate-600 font-medium block">
                Extra Notes or Requirements
              </label>
              <textarea
                id="host-notes-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 'Intermediate players preferred. Let's do a friendly 3 sets. Booking cost shared equally!'"
                rows={2}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white text-slate-800 text-xs transition-all"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="submit-match-req-btn"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-all shadow-xs"
            >
              Publish Match Call
            </button>
          </div>
        </form>
      )}

      {/* Filters Deck */}
      {viewMode === "matches" ? (
        <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 text-slate-700 text-xs font-bold uppercase tracking-wider">
              <Filter className="w-4 h-4 text-emerald-600" />
              <span>Match Lobby Filter Controls</span>
            </div>

            {/* Female Only Toggle Switch */}
            <label className="flex items-center gap-2 cursor-pointer bg-white border border-slate-200 px-3 py-1.5 rounded-xl hover:border-emerald-300 transition-all select-none">
              <input
                type="checkbox"
                checked={femaleOnlyToggle}
                onChange={(e) => setFemaleOnlyToggle(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5 accent-emerald-600"
              />
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Female-Only Division Match Calls Only</span>
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-200/60">
            {/* Standard Dropdowns */}
            <div className="md:col-span-12 flex flex-wrap gap-4">
              {/* City filter dropdown */}
              <div className="flex items-center gap-2 flex-1 min-w-[150px]">
                <span className="text-xs font-semibold text-slate-500">City:</span>
                <select
                  id="match-filter-city"
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                >
                  <option value="All">All Cities</option>
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Level filter dropdown */}
              <div className="flex items-center gap-2 flex-1 min-w-[150px]">
                <span className="text-xs font-semibold text-slate-500">Level:</span>
                <select
                  id="match-filter-level"
                  value={filterLevel}
                  onChange={(e) => setFilterLevel(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                >
                  <option value="All">All Levels</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Professional">Professional</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-bold uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter Players</span>
            </div>

            {/* City filter dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-semibold">City:</span>
              <select
                id="player-filter-city"
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                className="bg-white border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="All">All Cities</option>
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Female Only Toggle Switch */}
          <label className="flex items-center gap-2 cursor-pointer bg-white border border-slate-200 px-3 py-1.5 rounded-xl hover:border-emerald-300 transition-all select-none">
            <input
              type="checkbox"
              checked={femaleOnlyToggle}
              onChange={(e) => setFemaleOnlyToggle(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5 accent-emerald-600"
            />
            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Women&apos;s Division Players Only</span>
            </span>
          </label>
        </div>
      )}

      {/* Cards Deck Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {viewMode === "matches" ? (
          filteredMatches.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-3xs space-y-2">
              <p className="text-slate-500 font-medium">No active match requests match your filters.</p>
              <p className="text-xs text-slate-400">Click &quot;Create Match Request&quot; above to seed the first match call in your location!</p>
            </div>
          ) : (
            filteredMatches.map((match) => {
              const hasSpotsLeft = match.spotsNeeded > match.spotsFilled;
              return (
                <div
                  key={match.id}
                  id={`match-card-${match.id}`}
                  className="bg-white rounded-2xl border border-slate-100 shadow-3xs p-5 flex flex-col justify-between space-y-4 hover:border-emerald-200 hover:shadow-sm transition-all relative overflow-hidden"
                >
                  {/* Visual Accent for Full Match */}
                  {!hasSpotsLeft && (
                    <div className="absolute top-0 right-0 bg-slate-900 text-white text-[9px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                      Full Set Locked
                    </div>
                  )}

                  {/* Card Header Info */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${getSkillBadgeColor(
                            match.skillLevel
                          )}`}
                        >
                          {match.skillLevel}
                        </span>

                        {match.isFemaleOnly && (
                          <span className="bg-pink-50 text-pink-700 border border-pink-100 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                            👩 Female Only
                          </span>
                        )}
                        <span className="bg-slate-50 border border-slate-200 text-slate-500 font-mono text-[9px] font-extrabold px-2 py-0.5 rounded-md">
                          {getFIPRatingLabel(match.skillLevel)}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 font-mono">
                        {match.date}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-extrabold text-slate-800 text-base">{match.playerName}&apos;s Match</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{match.courtName}, {match.city}</span>
                      </p>
                    </div>
                  </div>

                  {/* Match Details Box */}
                  <div className="bg-slate-50 p-3 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold">{match.timeSlot}</span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                      <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                        Spots Available
                      </span>
                      <span className={`font-extrabold text-sm ${hasSpotsLeft ? "text-emerald-700" : "text-slate-400"}`}>
                        {match.spotsNeeded - match.spotsFilled} / {match.spotsNeeded}
                      </span>
                    </div>

                    {/* Joined Players */}
                    {match.joinedPlayers.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 space-y-1">
                        <span className="text-slate-400 text-[9px] uppercase font-bold block">Joined Players:</span>
                        <div className="flex flex-wrap gap-1">
                          {match.joinedPlayers.map((jp, idx) => (
                            <span
                              key={idx}
                              className="bg-emerald-100/70 text-emerald-950 text-[10px] px-2 py-0.5 rounded-md font-medium"
                            >
                              {jp}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {match.notes && (
                      <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-200 line-clamp-2">
                        &ldquo;{match.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Join Form / Actions */}
                  <div className="pt-2">
                    {joiningMatchId === match.id ? (
                      <form
                        onSubmit={(e) => submitJoinMatch(e, match.id)}
                        className="flex gap-2 animate-fade-in"
                      >
                        <input
                          type="text"
                          value={joinerName}
                          onChange={(e) => setJoinerName(e.target.value)}
                          placeholder="Enter your name..."
                          required
                          className="flex-1 px-3 py-1.5 bg-slate-50 border border-emerald-500/30 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                        <button
                          type="submit"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white p-1.5 rounded-lg shrink-0 flex items-center justify-center"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setJoiningMatchId(null)}
                          className="bg-slate-100 text-slate-500 text-xs px-2 rounded-lg"
                        >
                          X
                        </button>
                      </form>
                    ) : hasSpotsLeft ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => triggerJoinMatch(match.id)}
                          id={`join-match-btn-${match.id}`}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold py-2 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1"
                        >
                          <UserPlus className="w-3.5 h-3.5 shrink-0" />
                          <span>Join Match</span>
                        </button>
                        <a
                          href={`https://wa.me/${match.contact.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-slate-900 hover:bg-black text-white font-bold py-2 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    ) : (
                      <button
                        disabled
                        className="w-full bg-slate-100 text-slate-400 font-bold py-2 px-3 rounded-xl text-xs cursor-not-allowed text-center block"
                      >
                        Match Fully Securised
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )
        ) : (
          (() => {
            const filteredPlayers = MOCK_PLAYERS.filter((player) => {
              const matchesCity = filterCity === "All" || player.city === filterCity;
              const matchesFemaleOnly = !femaleOnlyToggle || player.pplCategory === "Women's";
              return matchesCity && matchesFemaleOnly;
            });

            if (filteredPlayers.length === 0) {
              return (
                <div className="col-span-full bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-3xs space-y-2">
                  <p className="text-slate-500 font-medium">No verified players match your filters.</p>
                  <p className="text-xs text-slate-400">Try modifying your city or PPL tier category selection above.</p>
                </div>
              );
            }

            return filteredPlayers.map((player) => {
              const courtInfo = courts.find((c) => c.name === player.favoriteCourt);
              const isSecure = courtInfo?.privateFemaleLockerRooms || courtInfo?.secureFacilities;

              let badgeStyles = "bg-blue-50 text-blue-700 border-blue-200";
              let categoryLabel = "Open Division • Play";
              if (player.pplCategory === "Women's") {
                badgeStyles = "bg-rose-50 text-rose-700 border-rose-200";
                categoryLabel = "Women&apos;s Division";
              }

              const handleInvitePlayer = () => {
                setPlayerName("Invited Player");
                setCity(player.city);
                setCourtName(player.favoriteCourt);
                setContact(player.contact);
                setNotes(`Challenging / inviting ${player.name} to an official Pakistan Padel set. Booking to be shared!`);
                setSkillLevel("Intermediate");
                setShowAddForm(true);
                const formEl = document.getElementById("toggle-add-match-btn");
                if (formEl) {
                  formEl.scrollIntoView({ behavior: "smooth" });
                }
              };

              return (
                <div
                  key={player.id}
                  id={`player-card-${player.id}`}
                  className="bg-white rounded-2xl border border-slate-100 shadow-3xs p-5 flex flex-col justify-between space-y-4 hover:border-emerald-200 hover:shadow-sm transition-all relative overflow-hidden"
                >
                  <div className={`absolute top-0 left-0 right-0 h-1 ${
                    player.pplCategory === "Women's" ? "bg-rose-500" : "bg-emerald-500"
                  }`} />

                  <div className="flex items-start justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3">
                      <img
                        referrerPolicy="no-referrer"
                        src={player.avatarUrl}
                        alt={player.name}
                        className={`w-12 h-12 rounded-full object-cover border-2 ${
                          player.pplCategory === "Women's" ? "border-rose-400" : "border-emerald-300"
                        }`}
                      />
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1">
                          {player.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {player.city}
                        </p>
                      </div>
                    </div>

                    <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md border uppercase tracking-wider ${badgeStyles}`}>
                      {player.pplCategory || "Open"}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-semibold text-slate-500 text-[10px] uppercase">PPL Division</span>
                      <span className="font-bold text-slate-800">{categoryLabel}</span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600 pt-1 border-t border-slate-100">
                      <span className="font-semibold text-slate-500 text-[10px] uppercase">FIP Rating</span>
                      <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                        {player.fipRating.toFixed(1)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600 pt-1 border-t border-slate-100">
                      <span className="font-semibold text-slate-500 text-[10px] uppercase">Matches Played</span>
                      <span className="font-bold text-slate-700">{player.matchesPlayed} Matches</span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600 pt-1 border-t border-slate-100">
                      <span className="font-semibold text-slate-500 text-[10px] uppercase">Fav Court</span>
                      <span className="font-bold text-slate-700 truncate max-w-[130px]">{player.favoriteCourt}</span>
                    </div>

                    {isSecure && (
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-emerald-800 font-bold text-[10px]">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Private Female Locker Room & Secure Access Verified</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleInvitePlayer}
                      className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold py-2.5 px-3 rounded-xl text-xs transition-all text-center"
                    >
                      Invite / Challenge
                    </button>
                    <a
                      href={`https://wa.me/${player.contact.replace(/[^0-9]/g, "")}?text=Hi%20${encodeURIComponent(player.name)},%20I%20found%20you%20on%20Padel%20Pakistan%20and%20wanted%20to%20challenge%20you%20to%20a%20PPL%20set!`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-slate-900 hover:bg-black text-white font-bold py-2.5 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              );
            });
          })()
        )}
      </div>
    </div>
  );
}
