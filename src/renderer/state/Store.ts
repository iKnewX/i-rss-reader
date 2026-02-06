import { ViewState, NewsItem, RSSFeed, Category } from "../../shared/types";

export interface AppState {
    view: ViewState;
    categories: Category[];
    currentCategoryId: string | null;
    filteredCategories: Category[];
    filteredFeeds: RSSFeed[];
    articles: NewsItem[];
    feedName: string;
    selectedIndex: number;
    articleCache: Map<string, string>;
    feedCache: Map<string, { timestamp: number; items: NewsItem[] }>;
    readArticles: Set<string>;
    likedArticles: Map<string, NewsItem>;
}

export class Store {
    state: AppState;

    constructor() {
        this.state = {
            view: 'categories',
            categories: [],
            currentCategoryId: null,
            filteredCategories: [],
            filteredFeeds: [],
            articles: [],
            feedName: "",
            selectedIndex: 0,
            articleCache: new Map<string, string>(),
            feedCache: new Map<string, { timestamp: number; items: NewsItem[] }>(),
            readArticles: new Set<string>(),
            likedArticles: new Map<string, NewsItem>()
        };

        this.loadCategories();
        this.loadReadState();
        this.loadLikedArticles();
        this.loadArticleCache();
        this.loadFeedCache();
    }

    /**
     * Loads categories and feeds from localStorage.
     * Falls back to empty list if storage is empty.
     */
    private loadCategories() {
        const stored = localStorage.getItem('rss_categories');
        if (stored) {
            try {
                this.state.categories = JSON.parse(stored);
            } catch (e) {
                console.error("Failed to parse stored categories, reverting to defaults", e);
                this.state.categories = [];
            }
        } else {
            this.state.categories = [];
        }
        this.state.filteredCategories = [...this.state.categories];
    }

    /**
     * Loads the set of read article IDs from localStorage.
     */
    private loadReadState() {
        const stored = localStorage.getItem('read_articles');
        if (stored) {
            try {
                this.state.readArticles = new Set(JSON.parse(stored));
            } catch (e) {
                console.error("Failed to parse read articles state", e);
                this.state.readArticles = new Set();
            }
        }
    }

    private loadLikedArticles() {
        const stored = localStorage.getItem('liked_articles');
        if (stored) {
            try {
                const data = JSON.parse(stored);
                if (Array.isArray(data)) {
                    this.state.likedArticles = new Map(data);
                }
            } catch (e) {
                console.error("Failed to parse liked articles", e);
                this.state.likedArticles = new Map();
            }
        }
    }

    /**
     * Loads article content cache from localStorage.
     */
    private loadArticleCache() {
        const stored = localStorage.getItem('article_cache');
        if (stored) {
            try {
                const data = JSON.parse(stored);
                this.state.articleCache = new Map(Object.entries(data));
            } catch (e) {
                console.error("Failed to parse article cache", e);
                this.state.articleCache = new Map();
            }
        }
    }

    /**
     * Loads feed cache from localStorage.
     */
    private loadFeedCache() {
        const stored = localStorage.getItem('feed_cache');
        if (stored) {
            try {
                const data = JSON.parse(stored);
                this.state.feedCache = new Map(Object.entries(data));
            } catch (e) {
                console.error("Failed to parse feed cache", e);
                this.state.feedCache = new Map();
            }
        }
    }

    /**
     * Persists the current categories tree to localStorage.
     */
    saveCategories() {
        localStorage.setItem('rss_categories', JSON.stringify(this.state.categories));
    }

    /**
     * Persists the set of read articles to localStorage.
     */
    saveReadState() {
        localStorage.setItem('read_articles', JSON.stringify([...this.state.readArticles]));
    }

    /**
     * Persists article content cache to localStorage.
     */
    saveArticleCache() {
        const data = Object.fromEntries(this.state.articleCache);
        localStorage.setItem('article_cache', JSON.stringify(data));
    }

    /**
     * Persists feed cache to localStorage.
     */
    saveFeedCache() {
        const data = Object.fromEntries(this.state.feedCache);
        localStorage.setItem('feed_cache', JSON.stringify(data));
    }

    /**
     * Marks an article as read and persists the state.
     */
    markArticleAsRead(link: string) {
        if (!link) return;
        this.state.readArticles.add(link);
        this.saveReadState();
    }

    /**
     * Clears all caches (articles, feeds, read state).
     */
    clearCache() {
        // Backup data for liked articles
        const likedLinks = Array.from(this.state.likedArticles.keys());
        const preservedCache = new Map<string, string>();
        const preservedRead = new Set<string>();

        likedLinks.forEach(link => {
            const cachedContent = this.state.articleCache.get(link);
            if (cachedContent !== undefined) {
                preservedCache.set(link, cachedContent);
            }
            if (this.state.readArticles.has(link)) {
                preservedRead.add(link);
            }
        });

        // Clear caches
        this.state.articleCache.clear();
        this.state.feedCache.clear();
        this.state.readArticles.clear();

        // Restore liked data
        preservedCache.forEach((val, key) => this.state.articleCache.set(key, val));
        preservedRead.forEach(val => this.state.readArticles.add(val));

        // Save states
        this.saveArticleCache();
        this.saveFeedCache();
        this.saveReadState();

        // Note: likedArticles are NOT cleared
    }

    saveLikedArticles() {
        const data = Array.from(this.state.likedArticles.entries());
        localStorage.setItem('liked_articles', JSON.stringify(data));
    }

    addLike(item: NewsItem) {
        if (!item.link) return;
        this.state.likedArticles.set(item.link, item);
        this.saveLikedArticles();
    }

    removeLike(link: string) {
        this.state.likedArticles.delete(link);
        this.saveLikedArticles();
    }

    isLiked(link: string): boolean {
        return this.state.likedArticles.has(link);
    }
}
