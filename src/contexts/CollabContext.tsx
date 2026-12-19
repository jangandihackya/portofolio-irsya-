import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import {
  COLLAB_CONSTRAINTS,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';

export type CollabRoomId = (typeof COLLAB_CONSTRAINTS.allowedRooms)[number];
export type CollabEntryType = (typeof COLLAB_CONSTRAINTS.allowedEntryTypes)[number];

export interface CollabNoteItem {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  roomId: CollabRoomId;
  entryType: CollabEntryType;
  sectionAnchor: string;
  content: string;
  resolved: boolean;
  createdAtMs: number;
}

export interface CollabVoteItem {
  id: string;
  entryId: string;
  roomId: CollabRoomId;
  authorId: string;
}

export interface CollabPresenceItem {
  id: string;
  authorId: string;
  authorName: string;
  roomId: CollabRoomId;
  activeSection: string;
  joinedAtMs: number;
}

interface CollabContextValue {
  user: User | null;
  authReady: boolean;
  isLoading: boolean;
  isLiveConnected: boolean;
  syncError: Error | null;
  hasMoreNotes: boolean;
  isLoadingMoreNotes: boolean;
  loadMoreNotes: () => Promise<void>;
  signInWithGoogle: () => Promise<User | null>;
  signOutGoogle: () => Promise<void>;
  getRoomNotes: (roomId: CollabRoomId) => CollabNoteItem[];
  getRoomNoteCount: (roomId: CollabRoomId) => number;
  getRoomPresence: (roomId: CollabRoomId, nowMs?: number) => CollabPresenceItem[];
  getVoteCount: (entryId: string) => number;
  hasUserVoted: (entryId: string) => boolean;
  createNote: (input: {
    roomId: CollabRoomId;
    authorName: string;
    authorRole: string;
    entryType: CollabEntryType;
    sectionAnchor: string;
    content: string;
  }) => Promise<void>;
  updateNote: (
    entryId: string,
    patch: {
      content: string;
      entryType: CollabEntryType;
      sectionAnchor: string;
      resolved: boolean;
    },
  ) => Promise<void>;
  toggleResolveNote: (entryId: string, nextResolved: boolean) => Promise<void>;
  deleteNote: (entryId: string) => Promise<void>;
  toggleVote: (entryId: string, roomId: CollabRoomId) => Promise<boolean>;
  setPresence: (roomId: CollabRoomId, activeSection: string) => Promise<void>;
  clearPresence: (roomId: CollabRoomId) => Promise<void>;
}

const CollabContext = createContext<CollabContextValue | null>(null);

const PRESENCE_STALE_MS = 5 * 60 * 1000;
const LIVE_NOTES_LIMIT = 50;
const OLDER_NOTES_PAGE_SIZE = 25;

function toPresenceDocId(roomId: CollabRoomId, uid: string): string {
  return `${roomId.replace(':', '_')}_${uid}`;
}

function mapNoteDoc(docSnap: QueryDocumentSnapshot<DocumentData>): CollabNoteItem {
  const d = docSnap.data();
  const ts = d.createdAt as Timestamp | undefined;
  return {
    id: docSnap.id,
    authorId: String(d.authorId ?? ''),
    authorName: String(d.authorName ?? ''),
    authorRole: String(d.authorRole ?? ''),
    roomId: d.roomId as CollabRoomId,
    entryType: (d.entryType as CollabEntryType) || 'insight',
    sectionAnchor: String(d.sectionAnchor ?? ''),
    content: String(d.content ?? ''),
    resolved: Boolean(d.resolved),
    createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
  };
}

export function CollabProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [liveNotes, setLiveNotes] = useState<CollabNoteItem[]>([]);
  const [olderNotes, setOlderNotes] = useState<CollabNoteItem[]>([]);
  const [hasMoreNotes, setHasMoreNotes] = useState(false);
  const [isLoadingMoreNotes, setIsLoadingMoreNotes] = useState(false);
  const [votes, setVotes] = useState<CollabVoteItem[]>([]);
  const [presence, setPresenceList] = useState<CollabPresenceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [syncError, setSyncError] = useState<Error | null>(null);

  const activePresenceRef = useRef<{ roomId: CollabRoomId; section: string } | null>(null);
  const pendingVotesRef = useRef<Set<string>>(new Set());
  const lastLiveDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const lastOlderDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const notesQuery = query(
      collection(db, 'collab_notes'),
      orderBy('createdAt', 'desc'),
      limit(LIVE_NOTES_LIMIT),
    );
    const votesQuery = query(
      collection(db, 'collab_votes'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const presenceQuery = query(
      collection(db, 'collab_presence'),
      orderBy('joinedAt', 'desc'),
      limit(20),
    );

    const unsubNotes = onSnapshot(
      notesQuery,
      (snapshot) => {
        const next = snapshot.docs.map(mapNoteDoc);
        lastLiveDocRef.current = snapshot.docs[snapshot.docs.length - 1] ?? null;
        if (!lastOlderDocRef.current) {
          setHasMoreNotes(snapshot.docs.length === LIVE_NOTES_LIMIT);
        }
        setLiveNotes(next);
        setIsLoading(false);
        setIsLiveConnected(true);
      },
      (err) => {
        setIsLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'collab_notes');
        } catch (structured) {
          setSyncError(structured instanceof Error ? structured : new Error(String(structured)));
        }
      },
    );

    const unsubVotes = onSnapshot(
      votesQuery,
      (snapshot) => {
        const next: CollabVoteItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            entryId: String(d.entryId ?? ''),
            roomId: d.roomId as CollabRoomId,
            authorId: String(d.authorId ?? ''),
          };
        });
        setVotes(next);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'collab_votes');
        } catch (structured) {
          setSyncError(structured instanceof Error ? structured : new Error(String(structured)));
        }
      },
    );

    const unsubPresence = onSnapshot(
      presenceQuery,
      (snapshot) => {
        const next: CollabPresenceItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const ts = d.joinedAt as Timestamp | undefined;
          return {
            id: docSnap.id,
            authorId: String(d.authorId ?? ''),
            authorName: String(d.authorName ?? ''),
            roomId: d.roomId as CollabRoomId,
            activeSection: String(d.activeSection ?? ''),
            joinedAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
          };
        });
        setPresenceList(next);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'collab_presence');
        } catch (structured) {
          setSyncError(structured instanceof Error ? structured : new Error(String(structured)));
        }
      },
    );

    return () => {
      unsubNotes();
      unsubVotes();
      unsubPresence();
    };
  }, []);

  // Best-effort cleanup of active presence when closing tab or navigating away
  useEffect(() => {
    if (!user) return;
    const handleUnloadCleanup = () => {
      const active = activePresenceRef.current;
      if (!active) return;
      activePresenceRef.current = null;
      const presenceId = toPresenceDocId(active.roomId, user.uid);
      void deleteDoc(doc(db, 'collab_presence', presenceId)).catch(() => {});
    };

    window.addEventListener('pagehide', handleUnloadCleanup);
    window.addEventListener('beforeunload', handleUnloadCleanup);
    return () => {
      window.removeEventListener('pagehide', handleUnloadCleanup);
      window.removeEventListener('beforeunload', handleUnloadCleanup);
    };
  }, [user]);

  const notes = useMemo(() => {
    if (olderNotes.length === 0) return liveNotes;
    const seen = new Set(liveNotes.map((n) => n.id));
    return [...liveNotes, ...olderNotes.filter((n) => !seen.has(n.id))];
  }, [liveNotes, olderNotes]);

  const loadMoreNotes = useCallback(async () => {
    const cursor = lastOlderDocRef.current ?? lastLiveDocRef.current;
    if (!cursor || isLoadingMoreNotes) return;

    setIsLoadingMoreNotes(true);
    try {
      const olderQuery = query(
        collection(db, 'collab_notes'),
        orderBy('createdAt', 'desc'),
        startAfter(cursor),
        limit(OLDER_NOTES_PAGE_SIZE),
      );
      const snap = await getDocs(olderQuery);
      const mapped = snap.docs.map(mapNoteDoc);
      if (snap.docs.length > 0) {
        lastOlderDocRef.current = snap.docs[snap.docs.length - 1];
        setOlderNotes((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          return [...prev, ...mapped.filter((item) => !existingIds.has(item.id))];
        });
      }
      setHasMoreNotes(snap.docs.length === OLDER_NOTES_PAGE_SIZE);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'collab_notes');
    } finally {
      setIsLoadingMoreNotes(false);
    }
  }, [isLoadingMoreNotes]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  }, []);

  const signOutGoogle = useCallback(async () => {
    if (user && activePresenceRef.current) {
      const prevRoom = activePresenceRef.current.roomId;
      activePresenceRef.current = null;
      const presenceId = toPresenceDocId(prevRoom, user.uid);
      await deleteDoc(doc(db, 'collab_presence', presenceId)).catch(() => {});
    }
    await signOut(auth);
  }, [user]);

  const votesByEntry = useMemo(() => {
    const map = new Map<string, CollabVoteItem[]>();
    for (const v of votes) {
      const arr = map.get(v.entryId) ?? [];
      arr.push(v);
      map.set(v.entryId, arr);
    }
    return map;
  }, [votes]);

  const getVoteCount = useCallback(
    (entryId: string) => votesByEntry.get(entryId)?.length ?? 0,
    [votesByEntry],
  );

  const hasUserVoted = useCallback(
    (entryId: string) => {
      if (!user) return false;
      const list = votesByEntry.get(entryId);
      return Boolean(list?.some((v) => v.authorId === user.uid));
    },
    [user, votesByEntry],
  );

  const getRoomNotes = useCallback(
    (roomId: CollabRoomId) => notes.filter((n) => n.roomId === roomId),
    [notes],
  );

  const getRoomNoteCount = useCallback(
    (roomId: CollabRoomId) => notes.filter((n) => n.roomId === roomId).length,
    [notes],
  );

  const getRoomPresence = useCallback(
    (roomId: CollabRoomId, nowMs?: number) => {
      const cutoff = (nowMs ?? Date.now()) - PRESENCE_STALE_MS;
      return presence.filter((p) => p.roomId === roomId && p.joinedAtMs >= cutoff);
    },
    [presence],
  );

  const createNote = useCallback<CollabContextValue['createNote']>(
    async ({ roomId, authorName, authorRole, entryType, sectionAnchor, content }) => {
      if (!user || !user.emailVerified) {
        throw new Error('Verified Google sign-in required.');
      }

      const cleanName = authorName.trim().slice(0, COLLAB_CONSTRAINTS.authorNameMax);
      const cleanRole = authorRole.trim().slice(0, COLLAB_CONSTRAINTS.authorRoleMax);
      const cleanAnchor = sectionAnchor.trim().slice(0, COLLAB_CONSTRAINTS.sectionAnchorMax);
      const cleanContent = content.trim().slice(0, COLLAB_CONSTRAINTS.contentMax);

      const newRef = doc(collection(db, 'collab_notes'));
      const path = `collab_notes/${newRef.id}`;
      try {
        await setDoc(newRef, {
          authorId: user.uid,
          authorName: cleanName,
          authorRole: cleanRole,
          roomId,
          entryType,
          sectionAnchor: cleanAnchor,
          content: cleanContent,
          resolved: false,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user],
  );

  const updateNote = useCallback<CollabContextValue['updateNote']>(
    async (entryId, patch) => {
      if (!user || !user.emailVerified) {
        throw new Error('Verified Google sign-in required.');
      }
      const path = `collab_notes/${entryId}`;
      try {
        await updateDoc(doc(db, 'collab_notes', entryId), {
          content: patch.content.trim().slice(0, COLLAB_CONSTRAINTS.contentMax),
          entryType: patch.entryType,
          sectionAnchor: patch.sectionAnchor.trim().slice(0, COLLAB_CONSTRAINTS.sectionAnchorMax),
          resolved: patch.resolved,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user],
  );

  const toggleResolveNote = useCallback(
    async (entryId: string, nextResolved: boolean) => {
      if (!user || !user.emailVerified) return;
      const path = `collab_notes/${entryId}`;
      try {
        await updateDoc(doc(db, 'collab_notes', entryId), {
          resolved: nextResolved,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user],
  );

  const deleteNote = useCallback(
    async (entryId: string) => {
      if (!user || !user.emailVerified) return;
      const path = `collab_notes/${entryId}`;
      try {
        await deleteDoc(doc(db, 'collab_notes', entryId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user],
  );

  const toggleVote = useCallback(
    async (entryId: string, roomId: CollabRoomId) => {
      if (!user || !user.emailVerified) return false;
      const voteId = `${entryId}_${user.uid}`;
      if (pendingVotesRef.current.has(voteId)) return true;

      pendingVotesRef.current.add(voteId);
      const path = `collab_votes/${voteId}`;
      const alreadyVoted = votes.some((v) => v.id === voteId);

      try {
        if (alreadyVoted) {
          await deleteDoc(doc(db, 'collab_votes', voteId));
        } else {
          await setDoc(doc(db, 'collab_votes', voteId), {
            entryId,
            roomId,
            authorId: user.uid,
            createdAt: serverTimestamp(),
          });
        }
        return true;
      } catch (err) {
        handleFirestoreError(err, alreadyVoted ? OperationType.DELETE : OperationType.CREATE, path);
      } finally {
        pendingVotesRef.current.delete(voteId);
      }
    },
    [user, votes],
  );

  const setPresence = useCallback(
    async (roomId: CollabRoomId, activeSection: string) => {
      if (!user || !user.emailVerified) return;
      const cleanSection = activeSection.trim().slice(0, COLLAB_CONSTRAINTS.sectionAnchorMax) || 'Overview';
      const current = activePresenceRef.current;
      if (current && current.roomId === roomId && current.section === cleanSection) {
        return;
      }

      const presenceId = toPresenceDocId(roomId, user.uid);
      const cleanName = (user.displayName || 'Collaborator')
        .trim()
        .slice(0, COLLAB_CONSTRAINTS.authorNameMax);

      activePresenceRef.current = { roomId, section: cleanSection };
      const path = `collab_presence/${presenceId}`;
      try {
        await setDoc(doc(db, 'collab_presence', presenceId), {
          authorId: user.uid,
          authorName: cleanName.length >= 2 ? cleanName : 'Visitor',
          roomId,
          activeSection: cleanSection,
          joinedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user],
  );

  const clearPresence = useCallback(
    async (roomId: CollabRoomId) => {
      if (!user) return;
      if (activePresenceRef.current?.roomId === roomId) {
        activePresenceRef.current = null;
      }
      const presenceId = toPresenceDocId(roomId, user.uid);
      try {
        await deleteDoc(doc(db, 'collab_presence', presenceId));
      } catch {
        // Ignore cleanup errors on unmount/signout
      }
    },
    [user],
  );

  return (
    <CollabContext.Provider
      value={{
        user,
        authReady,
        isLoading,
        isLiveConnected,
        syncError,
        hasMoreNotes,
        isLoadingMoreNotes,
        loadMoreNotes,
        signInWithGoogle,
        signOutGoogle,
        getRoomNotes,
        getRoomNoteCount,
        getRoomPresence,
        getVoteCount,
        hasUserVoted,
        createNote,
        updateNote,
        toggleResolveNote,
        deleteNote,
        toggleVote,
        setPresence,
        clearPresence,
      }}
    >
      {children}
    </CollabContext.Provider>
  );
}

export function useCollab(): CollabContextValue {
  const ctx = useContext(CollabContext);
  if (!ctx) {
    throw new Error('useCollab must be used inside CollabProvider.');
  }
  return ctx;
}
