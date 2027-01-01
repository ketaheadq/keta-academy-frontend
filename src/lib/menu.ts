import "server-only";
import { type BlogSummary, toBlogSummary } from "./blog";
import type { CmsPageCategory } from "./cms";
import { getNewestBlogs, getPageCategories } from "./content";

/** The blog's part of the menu: its topics by category, with their post counts, and the newest posts. */
export type BlogMenu = { categories: CmsPageCategory[]; latest: BlogSummary[] };

/** The menu shows the newest four; a few more, in case another category has posts too. */
const MENU_POSTS = 6;

export async function getBlogMenu(): Promise<BlogMenu> {
	const [categories, newest] = await Promise.all([getPageCategories(), getNewestBlogs(MENU_POSTS)]);
	return { categories, latest: newest.map((blog) => toBlogSummary(blog)) };
}
