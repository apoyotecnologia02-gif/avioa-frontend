import type { FeedAuthor, FeedPost } from "@/types/feed.types";

export function dedupeUsers(users: FeedAuthor[]): FeedAuthor[] {
  const seen = new Set<string>();
  const result: FeedAuthor[] = [];
  for (const user of users) {
    if (!user?.userId || seen.has(user.userId)) continue;
    seen.add(user.userId);
    result.push({
      userId: user.userId,
      name: user.name,
      avatarUrl: user.avatarUrl ?? null,
      // role: user.role,
    });
  }
  return result;
}

export function uniqueIds(ids: string[]): string[] {
  return Array.from(new Set(ids.filter(Boolean)));
}

export function haveSameUserIds(a: string[], b: string[]): boolean {
  const setA = new Set(a.filter(Boolean));
  const setB = new Set(b.filter(Boolean));
  if (setA.size !== setB.size) return false;
  for (const id of setA) {
    if (!setB.has(id)) return false;
  }
  return true;
}

export function getRecognizedUsers(
  post: Pick<FeedPost, "recognizedUsers" | "recognizedUser">,
): FeedAuthor[] {
  if (Array.isArray(post.recognizedUsers) && post.recognizedUsers.length > 0) {
    return dedupeUsers(post.recognizedUsers);
  }
  if (post.recognizedUser) {
    return dedupeUsers([post.recognizedUser]);
  }
  return [];
}

export function normalizeFeedPost(post: FeedPost): FeedPost {
  const recognizedUsers = getRecognizedUsers(post);
  return {
    ...post,
    recognizedUsers,
    recognizedUser: recognizedUsers[0] ?? null,
  };
}

export function formatRecognizedNames(
  users: FeedAuthor[],
  maxVisible = 2,
): string {
  const names = users.map((u) => u.name).filter(Boolean);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} y ${names[1]}`;
  if (names.length <= maxVisible) {
    return `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
  }
  const visible = names.slice(0, maxVisible).join(", ");
  const remaining = names.length - maxVisible;
  return `${visible} y +${remaining}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? "U";
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}
