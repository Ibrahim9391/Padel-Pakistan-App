import { MatchRequest, Court } from "./types";

/**
 * Filters the matchmaking array and includes a toggle that filters matches specifically for female-only divisions.
 * 
 * @param matchmaking - The list of match requests to filter.
 * @param femaleOnlyMatchesOnly - Boolean flag. If true, only returns matches that are female-only.
 * @returns Filtered list of matchmaking requests.
 */
export function filterMatchmaking(
  matchmaking: MatchRequest[],
  femaleOnlyMatchesOnly: boolean
): MatchRequest[] {
  return matchmaking.filter((match) => {
    // Female-Only Matches filter logic
    const matchesFemaleOnly = !femaleOnlyMatchesOnly || match.isFemaleOnly === true || match.pplCategory === "Women's";
    return matchesFemaleOnly;
  });
}

/**
 * Filters courts specifically for female-only match lobbies, returning venues that host secure facilities
 * (e.g. private female locker rooms and safe-zone features).
 * 
 * @param courts - The list of courts to filter.
 * @param femaleOnlyMatchesOnly - Boolean flag. If true, only returns venues with secure female amenities.
 * @returns Filtered list of court venues.
 */
export function filterCourts(
  courts: Court[],
  femaleOnlyMatchesOnly: boolean
): Court[] {
  return courts.filter((court) => {
    if (femaleOnlyMatchesOnly) {
      return court.privateFemaleLockerRooms === true || court.secureFacilities === true;
    }
    return true;
  });
}
