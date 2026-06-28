export interface Court {
  id: string;
  name: string;
  city: string;
  address: string;
  rating: number;
  image: string;
  pricePerHour: number;
  courtsCount: number;
  contact: string;
  amenities: string[];
  lat?: number;
  lng?: number;
  // Extended fields for real-world details
  type?: string;               // e.g., "Indoor (Air-Conditioned)" or "Outdoor"
  pricePeak?: number;          // e.g., 8000
  priceOffPeak?: number;       // e.g., 6500
  secureFacilities?: boolean;  // Tagged for separate female-only facilities
  privateFemaleLockerRooms?: boolean; // Secure locker room setup
  availableSlots?: string[];   // Custom slots
}

export interface Player {
  id: string;
  name: string;
  city: string;
  pplCategory?: "Women's";
  fipRating: number;
  matchesPlayed: number;
  favoriteCourt: string;
  avatarUrl: string;
  contact: string;
  availableForMatchmaking: boolean;
}

export interface Booking {
  id: string;
  courtId: string;
  courtName: string;
  date: string;
  timeSlot: string;
  playerName: string;
  contact: string;
  status: "Confirmed" | "Pending";
  matchType?: "Singles" | "Doubles";
  perPersonFee?: number;
  totalCost?: number;
}

export interface MatchRequest {
  id: string;
  playerName: string;
  skillLevel: "Beginner" | "Intermediate" | "Advanced" | "Professional";
  city: string;
  courtName: string;
  date: string;
  timeSlot: string;
  spotsNeeded: number;
  spotsFilled: number;
  contact: string;
  notes?: string;
  joinedPlayers: string[]; // List of player names who joined
  pplCategory?: "Women's";
  isFemaleOnly?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}
