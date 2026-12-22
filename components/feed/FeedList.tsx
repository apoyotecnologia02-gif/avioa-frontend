"use client";

import { useCallback, useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import { useFeedSocket } from "@/hooks/useFeedSocket";
import { useFeedStore } from "@/store/feedStore";
import { CreatePostBox } from "./CreatePostBox";
import { BirthdaysSidebar } from "./BirthdaysSidebar";
import { FeedSkeleton } from "./FeedSkeleton";
import { PostCard } from "./PostCard";
import { FeedQuickActions } from "./FeedQuickActions";
import { FeedQuickActionsMobile } from "./FeedQuickActionsMobile";
import { cn } from "@/lib/utils";
import { FlightDeals } from "./FlightDeals";

const scrollbarStyles = `
  [&::-webkit-scrollbar]:w-1.5
  [&::-webkit-scrollbar]:h-1.5
  [&::-webkit-scrollbar-track]:bg-muted/20
  [&::-webkit-scrollbar-track]:rounded-full
  [&::-webkit-scrollbar-thumb]:bg-muted-foreground/25
  [&::-webkit-scrollbar-thumb]:rounded-full
  [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/40
  dark:[&::-webkit-scrollbar-track]:bg-muted/15
  dark:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/30
  dark:[&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50
  scrollbar-width:thin
  scrollbar-color:hsl(var(--muted-foreground)/0.25) transparent
`;

export function FeedList() {
  useFeedSocket();

  const {
    posts,
    isLoading,
    isLoadingMore,
    hasMore,
    fetchMore,
    fetchFeed,
    fetchBirthdays,
  } = useFeedStore();

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchFeed(true);
    fetchBirthdays();
  }, [fetchFeed, fetchBirthdays]);

  const setSentinel = useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    sentinelRef.current = node;
    if (!node) return;

    const root = node.closest("main") as HTMLElement | null;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        const s = useFeedStore.getState();
        if (s.hasMore && !s.isLoadingMore && !s.isLoading) {
          s.fetchMore();
        }
      },
      {
        root,
        rootMargin: "600px 0px",
        threshold: 0,
      },
    );
    observerRef.current.observe(node);
  }, []);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  useEffect(() => {
    if (isLoading || isLoadingMore || !hasMore) return;
    const el = sentinelRef.current;
    const container = el?.closest("main") as HTMLElement | null;
    if (!el || !container) return;

    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (eRect.top < cRect.bottom + 600) {
      fetchMore();
    }
  }, [posts.length, isLoading, isLoadingMore, hasMore, fetchMore]);

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
        fetchMore();
      }
    },
    [hasMore, isLoadingMore, fetchMore],
  );

  useEffect(() => {
    const observer = new IntersectionObserver(handleObserver, {
      threshold: 0.5,
    });
    const target = observerTarget.current;
    if (target) observer.observe(target);
    return () => {
      if (target) observer.unobserve(target);
    };
  }, [handleObserver]);

  return (
    <div className="w-full h-full overflow-hidden">
      <div className="h-full w-full">
        <div className="grid grid-cols-1 2xl:grid-cols-[minmax(240px,280px)_minmax(0,1fr)_minmax(240px,280px)] gap-4 2xl:gap-6 h-full min-h-0">
          {/* ===== COLUMNA IZQUIERDA — FlightDeals ===== */}
          <aside className="hidden 2xl:flex min-w-0 min-h-0 h-full flex-col">
            <div
              className={cn(
                "h-full w-full bg-card rounded-2xl border border-border/50 shadow-sm overflow-y-auto",
                scrollbarStyles,
              )}
            >
              <FlightDeals />
            </div>
          </aside>

          {/* ===== COLUMNA CENTRAL — FEED ===== */}
          <main
            className={cn(
              "min-w-0 min-h-0 h-full flex flex-col gap-4 overflow-y-auto pr-1 pb-4",
              scrollbarStyles,
            )}
          >
            <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
              <CreatePostBox />

              {isLoading && posts.length === 0 ? (
                <FeedSkeleton />
              ) : posts.length === 0 ? (
                <EmptyState />
              ) : (
                <>
                  {posts.map((post) => (
                    <PostCard key={post.feedPostId} post={post} />
                  ))}
                  <div ref={setSentinel} className="h-2" />

                  {isLoadingMore && <FeedSkeleton count={1} />}

                  {!hasMore && posts.length > 3 && (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      Has llegado al final del feed ✨
                    </p>
                  )}
                </>
              )}
            </div>
          </main>

          {/* ===== COLUMNA DERECHA — Cumpleaños + Acciones ===== */}
          <aside className="hidden 2xl:grid min-w-0 min-h-0 h-full grid-rows-2 gap-4 2xl:gap-6">
            <div className="min-h-0 overflow-hidden">
              <BirthdaysSidebar />
            </div>
            <div className="min-h-0 overflow-hidden">
              <FeedQuickActions />
            </div>
          </aside>
        </div>
      </div>
      <FeedQuickActionsMobile />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border/60 bg-muted/10 p-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Sparkles className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold">Todavía no hay publicaciones</h3>
      <p className="mt-1 max-w-xs text-xs text-muted-foreground">
        Sé la primera persona en compartir algo con el equipo.
      </p>
    </div>
  );
}
