"use client";

import { useEffect } from "react";
import { PostsScreen } from "./posts-screen";
import { pretendEmpty } from "./store";

/** Your posts are safe. They're set aside while this page is open. */
export function EmptyLab({ look = "typewriter" }: { look?: "typewriter" | "minimal" | "plain" }) {
  useEffect(() => pretendEmpty(), []);
  return <PostsScreen rows="library" empty={look} />;
}
