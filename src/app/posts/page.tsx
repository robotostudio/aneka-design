import type { Metadata } from "next";
import { PostsScreen } from "@/sections/posts/posts-screen";

export const metadata: Metadata = { title: "Posts · Aneka" };

export default function PostsPage() {
  return <PostsScreen rows="library" />;
}
