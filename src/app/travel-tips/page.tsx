import { getAllBlogPosts } from "@/lib/blog"
import TravelTipsView from "./TravelTipsView"

// Posts are fetched on the server so the page HTML holds the full content
// for search engines; it used to load them in the browser after render.
export const revalidate = 3600

export default async function TravelTipsPage() {
  const posts = await getAllBlogPosts()
  return <TravelTipsView posts={posts} />
}
