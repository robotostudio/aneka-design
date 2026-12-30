import { StatusMark } from "@/sections/posts/row";
import type { Post } from "@/sections/posts/store";

/** The posts list's own mark, so live looks the same wherever you see it. */
export const PostStatus = ({ status }: { status: Post["status"] }) => <StatusMark post={{ status } as Post} />;
