# Security Specification for StaySpace

## Data Invariants
1. A Kost must have a unique ID and a valid ownerId.
2. Only the owner of a Kost can update or delete it.
3. Users can only read their own private profile data (if any was split), but here we assume profiles are public for simplicity or we'll restrict reads to authenticated users.
4. Favorites are strictly private to the user who created them.
5. `price` must be a positive number.
6. `rating` is system-managed (though for now we permit creation with initial rating).

## The "Dirty Dozen" Payloads (Red Team Test)
1. **Identity Theft**: User A tries to create a Kost with `ownerId: "UserB"`. (Expected: Denied)
2. **Unauthorized Update**: User B tries to update User A's Kost price. (Expected: Denied)
3. **Ghost Deletion**: User C tries to delete User A's Kost. (Expected: Denied)
4. **Favorite Poaching**: User A tries to read User B's favorites subcollection. (Expected: Denied)
5. **Role Escalation**: User A tries to update their own role from "user" to "admin". (Expected: Denied)
6. **Negative Price**: Creating a Kost with `price: -100`. (Expected: Denied)
7. **Malformed ID**: Creating a Kost with an ID containing special characters that bypass filters. (Expected: Denied)
8. **Shadow Field**: Adding `isVerified: true` to a Kost update when not allowed. (Expected: Denied)
9. **Spam Rating**: Updating a Kost's rating directly to 9999. (Expected: Denied if restricted)
10. **Orphaned Favorite**: Creating a favorite for a non-existent KostId. (Expected: Denied)
11. **PII Leak**: Reading all users' emails without authentication. (Expected: Denied)
12. **Future Timestamp**: Setting `updatedAt` to a future date instead of `request.time`. (Expected: Denied)

## Test Runner Plan
Using `@firebase/rules-unit-testing` or similar logic in `firestore.rules.test.ts`.
