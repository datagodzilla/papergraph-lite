# PubIntelligence (PaperGraph Lite): Blog Posts
*Created: 2026-12-13 18:18 EST*

Two posts for this project, drafted here and published on the Clinical AI Insider blog. They sell under the PubIntelligence name and say that it's built on the open-source PaperGraph Lite project:

- **Repository:** <https://github.com/clinicalaiinsider/clinicalaiinsider.github.io> (Jekyll on GitHub Pages)
- **Live at:** <https://www.clinicalaiinsider.com/blog/>. Each post's address is `/blog/<slug>/`, where `<slug>` is the post's file name without its date (the site's `permalink: /blog/:title/`).

Each draft has its own job and publishing slug:

| File | What it covers | Slug to publish under |
| -- | -- | -- |
| `BLOG_POST_KICKOFF_12132026.md` | Introduces the tool: the searcher's problem, requirements as user needs, tools used, architecture, a walkthrough of a real question, and where to try it | `pubintelligence-a-pubmed-search-that-shows-its-work` |
| `BLOG_POST_RESULTS_12132026.md` | How well it works: what is live, measured results stated as facts, features not on the public site and why, lessons learned | `pubintelligence-how-well-it-works` |
| `LINKEDIN_POST_12152026.md` | A LinkedIn post of at most 500 characters: what PubIntelligence does, an invitation to try it, the results post and the repository links, and the intended-use line. Gitignored: it stays on the developer's machine | Not a blog post; pasted into LinkedIn |

The results post links to the first post at `/blog/pubintelligence-a-pubmed-search-that-shows-its-work/`, so publish the first post first, under that exact slug. The first post mentions a follow-up post without linking to it, so it reads correctly before the second one is live.

**Where they stand (2026-12-14):** both posts are live, and linked from the project README's Blog posts section, at <https://www.clinicalaiinsider.com/blog/pubintelligence-a-pubmed-search-that-shows-its-work/> and <https://www.clinicalaiinsider.com/blog/pubintelligence-how-well-it-works/>. Since 2026-12-15, pushing the blog repository's `master` branch publishes the site: its GitHub Actions workflow builds and deploys it (step 7). Both drafts' front matter matches the published format in step 3 below; the drafts also keep their `created` line.

**Rules:** the claims rules in [`../MARKETING_SPEC_12102026.md`](../MARKETING_SPEC_12102026.md) apply. No number goes beyond a committed project record, no invented statistics, users or testimonials, and every feature that isn't live is labelled in the same sentence or table row. Synthetic data only; no keys, private emails, local paths, abstracts or paper titles.

**Public wording:** the posts don't mention internal record IDs, project-planning material, or the scores the project set out to reach. Results appear as plain measurements, and the byline is `author: "Clinical AI Insider"`, never a personal name. The internal records stay the source for every number; check against them before publishing, but don't cite them in the posts.

<!-- toc -->
## Contents

- [Images to Copy](#images-to-copy)
- [Publishing](#publishing)

<!-- /toc -->

## Images to Copy

Each image path in the posts needs a file in the blog's `assets/images/posts/`. Copy these project files to those names:

| Name in `assets/images/posts/` | Copy from (project root) | Used in |
| -- | -- | -- |
| `papergraph-lite-intro-hero.png` | `marketing/blog/figures/fig-intro-how-it-works.png` | First post: card and social image |
| `papergraph-lite-getting-started.png` | `00_IMAGES/user-manual/01-getting-started.png` | First post: "Introduction" |
| `papergraph-lite-intro-how-it-works.png` | `marketing/blog/figures/fig-intro-how-it-works.png` | First post: "Architecture" |
| `papergraph-lite-search-line.png` | `00_IMAGES/user-manual/02-search-line-lace.png` | First post: "Usage Example", Step 2 |
| `papergraph-lite-results-hero.png` | `00_IMAGES/user-manual/01-getting-started.png` | Results post: card and social image |
| `papergraph-lite-fig-2.png` | `docs/architecture/figures/fig-2-architecture-request-flow.png` | Results post: "How It Works, As Built" |

The first post's figure shows the tool as it is today: the live search on top, and the optional answer, labelled "not on the public site yet", underneath. Its spec is `figures/fig-intro-how-it-works.json`, rendered with the diagram kit. It replaces the earlier kickoff figure (the other `fig-kickoff-*` files in `figures/`), which can be deleted once the new files are copied over.

The two screenshots were captured on 10 and 11 December 2026, before results came in pages of 10, so neither shows the pager. The search-line caption says PubMed found 12 papers "when this screenshot was taken", because a live search can return a different count later.

## Publishing

Publishing is outward-facing, so the project owner pushes it. An agent may prepare the commit in the blog clone, but never pushes:

1. Check the trademark and domain for "PubIntelligence" first. The brand guide allows the name on drafts only until that check is done.
2. In your local clone of the blog repository, copy each post to `_posts/` as `YYYY-MM-DD-<slug>.md`, using the slugs above (Jekyll needs that name; the drafts here keep their dated names). The blog repository's own commands can do the rest: `/notebooklm-publish-github <path-to-post>` to publish and `/notebooklm-testbuild-blogpost <post URL>` to check the live page.
3. Make the front matter match the blog's own posts, with the HealthPlus post as the model:
   - **Key order:** `layout`, `title`, `date`, `author`, `categories`, `tags`, `description`, `excerpt`, `image`, `reading_time`, `toc`, `mermaid`, `comments`, `keywords`.
   - **`date`:** the publish date, as `YYYY-MM-DD`.
   - **`author`:** `"Clinical AI Insider"`. Without it, the blog's default author (under `defaults`, scope `posts`, in `_config.yml`) puts a personal name in the page's `<meta name="author">` tag and in the post's `feed.xml` entry.
   - **`categories` and `tags`:** three lowercase categories ending in `projects`, and about ten Title-Case tags. The page shows the first three tags under the title.
   - **`reading_time`:** a plain number. The layout adds "min read", so `"9 min"` would show as "9 min min read".
   - **Published copy only:** drop the `created` line and any `#` comments. The drafts here keep `created`.
4. Copy the images in the table above, and check the image paths and alt text.
5. Check every number against the project's records once more, and confirm that `SHOW_ANSWER`, `SHOW_MEDCPT` and `SHOW_METRICS` in `web/lib/config.ts` are still `false`. If any switch has changed, update both posts first.
6. Build the blog locally, then check the post page's author tag, images and Contents links, and its entry in `feed.xml`.
7. Publish the first post, then the results post: commit only the post and its images (never the blog clone's untracked workflow files), and push the `master` branch. The push starts the **Deploy Jekyll site to Pages** workflow in the blog repository's Actions tab, which builds the site on GitHub and deploys it in about a minute. Check that the run is green, then open each post at `https://www.clinicalaiinsider.com/blog/<slug>/`, and link it from the project's README.
   - **If the run ends in "Startup failure":** the reason is on the run's web page, under Annotations. A blocked action means the Actions policy (Settings → Actions → General, for both the organization and the repository) must allow actions created by GitHub and `ruby/setup-ruby@v1`. A run that fails to start can't be re-run: start a new one with **Run workflow**.
   - **Post times:** GitHub builds in UTC, so post times end in `+00:00`; the date on the page is the one in the front matter.
   - **Fallback:** the old prebuilt `gh-pages` branch is still in the repository. Setting the Pages source back to it (Settings → Pages) restores the earlier site while a broken deploy is fixed.
