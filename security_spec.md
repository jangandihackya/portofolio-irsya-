# Firestore Security Specification (`testimonials`, `collab_notes`, `collab_votes`, `collab_presence`)

## 1. Data Invariants
1. Default-deny catch-all `match /{document=**}` must be the first block inside `match /databases/{database}/documents`.
2. Every document ID across all collections must match `^[a-zA-Z0-9_-]+$` (`1..128` chars).
3. Zero Personally Identifiable Information (`email`, `phone`, `address`) is stored in `/testimonials`, `/collab_notes`, `/collab_votes`, or `/collab_presence`.
4. All writes require verified Google authentication (`request.auth != null && request.auth.token.email_verified == true`) and strict `authorId == request.auth.uid` ownership binding.
5. Server timestamp integrity: `createdAt` (or `joinedAt` on `collab_presence`) must equal `request.time` on `create`, and `createdAt`, `authorId`, `roomId` are immutable on `update`.
6. Strict enum allowlists: `roomId` is restricted to the 6 valid portfolio notes/case studies, and `entryType` is restricted to `insight`, `question`, or `feedback`.
7. Vote integrity: `/collab_votes/{voteId}` enforces deterministic key `voteId == entryId + '_' + request.auth.uid` and verifies parent note existence via `exists(/databases/$(database)/documents/collab_notes/$(incoming().entryId))`.
8. Bounded public list queries: `list` queries require an explicit `limit` (`<= 25` testimonials, `<= 50` collab_notes, `<= 100` collab_votes, `<= 20` collab_presence).
9. Client inquiries PII protection (`/inquiries/{inquiryId}`): Public visitors may only `create` a strictly validated inquiry with `status == 'new'` and `createdAt == request.time`. Only the verified portfolio admin (`jangandihackya99@gmail.com`) may `get`, `list`, `update` (`status` only), or `delete` inquiries.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Creating a `collab_notes` entry without `request.auth` -> denied by `isVerifiedUser()`.
2. **Unverified Email Create**: Verified=false user writes to `/collab_notes/n1` -> denied by `email_verified == true`.
3. **Identity Spoofing**: User `uid_A` creates a `collab_notes` or `collab_presence` doc with `authorId: "uid_B"` -> denied by `incoming().authorId == request.auth.uid`.
4. **Ghost / Shadow Field Injection**: `{ ..., email: "leak@example.com" }` or `{ ..., isPinned: true }` -> denied by `hasOnly(...)`.
5. **Path ID Poisoning**: Writing `/collab_notes/bad$id!@#` or >128-char ID -> denied by `isValidId()`.
6. **Arbitrary Room Injection**: `{ ..., roomId: "project:fake-room" }` -> denied by explicit `roomId` enum check.
7. **Timestamp Forgery**: Client sends `{ ..., createdAt: Timestamp(2020-01-01) }` -> denied by `incoming().createdAt == request.time`.
8. **Payload Exhaustion**: 2,000-char `content` in `collab_notes` or 5,000-char `message` in `inquiries` -> denied by `.size()` limits.
9. **Unauthorized Update (Another User)**: `uid_B` edits `uid_A`'s annotation -> denied by `existing().authorId == request.auth.uid`.
10. **Unauthorized Inquiry Read**: Non-admin user (or unauthenticated user) attempts `get` or `list` on `/inquiries` -> denied by `isAdmin()`.
11. **Duplicate / Orphaned Vote Forgery**: Creating `/collab_votes/random_id` for a non-existent `entryId` or without matching `${entryId}_${uid}` key -> denied by deterministic ID & `exists(...)`.
12. **Arbitrary Collection Write**: Writing to `/users/1` or `/secrets/1` -> denied by default-deny catch-all.
