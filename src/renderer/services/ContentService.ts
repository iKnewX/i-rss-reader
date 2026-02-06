import { NewsItem } from "../../shared/types";
import { Store } from "../state/Store";

/**
 * Service responsible for fetching, caching, and preloading article content.
 * Decouples data acquisition logic from the main UI controller.
 */
export class ContentService {
    private store: Store;

    constructor(store: Store) {
        this.store = store;
    }

    /**
     * Fetches article content via the main process.
     * Falls back to the RSS summary if parsing fails or returns empty content.
     */
    async fetchArticleWithFallback(article: NewsItem): Promise<string> {
        let markdown = await window.electronAPI.fetchArticle(article.link, article.title);

        if (!markdown) {
            console.warn(`[ContentService] Failed to fetch content for: ${article.title}. Using fallback.`);
            const fallbackContent = article.content || article.contentSnippet || "No content available.";
            markdown = `# ${article.title}\n\n> **Note:** Full article content could not be loaded. Displaying RSS summary.\n\n${fallbackContent}`;
        }
        return markdown;
    }

    /**
     * Preloads the next and previous articles in the list to improve navigation speed.
     */
    async preloadAdjacentArticles() {
        const { selectedIndex, articles } = this.store.state;

        // Preload next article
        if (selectedIndex + 1 < articles.length) {
            this.preloadArticle(articles[selectedIndex + 1]);
        }

        // Preload previous article
        if (selectedIndex - 1 >= 0) {
            this.preloadArticle(articles[selectedIndex - 1]);
        }
    }

    /**
     * internal helper to fetch and cache a single article.
     */
    private async preloadArticle(article: NewsItem) {
        // Skip if already cached or invalid
        if (!article || !article.link || this.store.state.articleCache.has(article.link)) {
            return;
        }

        try {
            const markdown = await this.fetchArticleWithFallback(article);
            this.store.state.articleCache.set(article.link, markdown);
            this.store.saveArticleCache();
        } catch (e) {
            // Silent fail for preloading is acceptable
            console.error(`[ContentService] Preload failed for ${article.title}`, e);
        }
    }
}
