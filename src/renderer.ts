import './styles.css';
import { NewsItem, RSSFeed, Category } from './shared/types';
import { createCategoryList } from './renderer/components/CategoryList';
import { createFeedList } from './renderer/components/FeedList';
import { createArticleList } from './renderer/components/ArticleList';
import { createReaderView } from './renderer/components/ReaderView';
import { Store } from './renderer/state/Store';
import { KeyboardManager } from './renderer/managers/KeyboardManager';
import { GestureManager } from './renderer/managers/GestureManager';
import { ModalManager } from './renderer/managers/ModalManager';
import { ContentService } from './renderer/services/ContentService';
import { DataPersistenceManager } from './renderer/managers/DataPersistenceManager';
import { AppController } from './renderer/interfaces';
import { i18n } from './renderer/locales';

// Renderer process started

// Global Declaration for Electron API
declare global {
    interface Window {
        electronAPI: {
            fetchRSS: (url: string) => Promise<NewsItem[]>;
            fetchArticle: (url: string, title: string) => Promise<string | null>;
            openExternal: (url: string) => Promise<void>;
            quitApp: () => void;
        };
    }
}

// Global DOM elements
const searchInput = document.getElementById('search-input') as HTMLInputElement;
const contentArea = document.querySelector('.content-area') as HTMLElement;

/**
 * Main Application Controller
 * Orchestrates State, UI Rendering, and Input Handling.
 */
class App implements AppController {
    store: Store;
    keyboardManager: KeyboardManager;
    gestureManager: GestureManager;
    modalManager: ModalManager;
    dataManager: DataPersistenceManager;
    contentService: ContentService;

    // UI State for scroll handling
    private lastScrollTop = 0;
    private lastKeyTime = 0;
    private readerTimer: NodeJS.Timeout | null = null;

    constructor() {
        this.store = new Store();
        this.contentService = new ContentService(this.store);

        // Initialize Managers
        this.keyboardManager = new KeyboardManager(this);
        this.gestureManager = new GestureManager(this);
        this.modalManager = new ModalManager();
        this.dataManager = new DataPersistenceManager();

        this.init();
    }

    private init() {
        const appContainer = document.querySelector('.app-container') as HTMLElement;
        if (appContainer) {
            appContainer.style.opacity = '0';
            appContainer.style.transition = 'opacity 0.3s ease-in';
        }

        // Update static texts before rendering dynamic content
        this.updateStaticTexts();

        // Restore view state after language switch
        const preReloadView = sessionStorage.getItem('pre-reload-view');
        const preReloadCategory = sessionStorage.getItem('pre-reload-category');

        if (preReloadView === 'feeds' && preReloadCategory) {
            sessionStorage.removeItem('pre-reload-view');
            sessionStorage.removeItem('pre-reload-category');
            this.openCategory(preReloadCategory);
        } else {
            sessionStorage.removeItem('pre-reload-view');
            sessionStorage.removeItem('pre-reload-category');
            this.renderCategories();
        }

        this.setupSearch();
        this.setupMenuListeners();
        this.setupScrollListener();

        this.keyboardManager.setupGlobalListeners();
        this.gestureManager.setupReaderNavigation((delta) => this.navigateToArticle(delta));

        this.setupModals();

        // Fade in after content is rendered
        if (appContainer) {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setTimeout(() => {
                        appContainer.style.opacity = '1';
                    }, 100);
                });
            });
        }

        // Background refresh: every hour after 2 minutes
        setTimeout(() => {
            this.refreshExpiredFeeds();
            setInterval(() => this.refreshExpiredFeeds(), 3600 * 1000);
        }, 120 * 1000);
    }

    // --- Update Static HTML Texts ---

    private updateStaticTexts() {
        // Update page title
        document.title = i18n.app.title;

        // Update menu items
        const exportBtn = document.getElementById('export-btn');
        const importBtn = document.getElementById('import-btn');
        const refreshBtn = document.getElementById('refresh-btn');
        const clearCacheBtn = document.getElementById('clear-cache-btn');
        const quitAppBtn = document.getElementById('quit-app-btn');

        if (exportBtn) {
            exportBtn.innerHTML = `<span class="menu-icon">📤</span> ${i18n.menu.export}`;
        }
        if (importBtn) {
            importBtn.innerHTML = `<span class="menu-icon">📥</span> ${i18n.menu.import}`;
        }
        if (refreshBtn) {
            refreshBtn.innerHTML = `<span class="menu-icon">🔄</span> ${i18n.menu.refresh}`;
        }
        if (clearCacheBtn) {
            clearCacheBtn.innerHTML = `<span class="menu-icon">🗑️</span> ${i18n.menu.clear_cache}`;
        }
        if (quitAppBtn) {
            quitAppBtn.innerHTML = `<span class="menu-icon">❌</span> ${i18n.menu.quit}`;
        }

        // Update Add Category Modal
        const addCategoryModal = document.getElementById('add-category-modal');
        if (addCategoryModal) {
            const title = addCategoryModal.querySelector('h2');
            const nameLabel = addCategoryModal.querySelector('label[for="category-title"]');
            const nameInput = addCategoryModal.querySelector('#category-title') as HTMLInputElement;
            const iconLabel = addCategoryModal.querySelectorAll('label')[1];
            const iconInput = addCategoryModal.querySelector('#category-icon') as HTMLInputElement;
            const cancelBtn = addCategoryModal.querySelector('#cancel-add-category-btn');
            const confirmBtn = addCategoryModal.querySelector('#confirm-add-category-btn');

            if (title) title.textContent = i18n.modal.add_category.title;
            if (nameLabel) nameLabel.textContent = i18n.modal.add_category.name_label;
            if (nameInput) nameInput.placeholder = i18n.modal.add_category.name_placeholder;
            if (iconLabel) iconLabel.textContent = i18n.modal.add_category.icon_label;
            if (iconInput) iconInput.placeholder = i18n.modal.add_category.icon_placeholder;
            if (cancelBtn) cancelBtn.textContent = i18n.modal.add_category.cancel;
            if (confirmBtn) confirmBtn.textContent = i18n.modal.add_category.confirm;
        }

        // Update Add Feed Modal
        const addFeedModal = document.getElementById('add-feed-modal');
        if (addFeedModal) {
            const title = addFeedModal.querySelector('h2');
            const titleLabel = addFeedModal.querySelector('label[for="feed-title"]');
            const titleInput = addFeedModal.querySelector('#feed-title') as HTMLInputElement;
            const urlLabel = addFeedModal.querySelector('label[for="feed-url"]');
            const urlInput = addFeedModal.querySelector('#feed-url') as HTMLInputElement;
            const iconLabel = addFeedModal.querySelectorAll('label')[2];
            const iconInput = addFeedModal.querySelector('#feed-icon') as HTMLInputElement;
            const cancelBtn = addFeedModal.querySelector('#cancel-add-btn');
            const confirmBtn = addFeedModal.querySelector('#confirm-add-btn');

            if (title) title.textContent = i18n.modal.add_feed.title;
            if (titleLabel) titleLabel.textContent = i18n.modal.add_feed.title_label;
            if (titleInput) titleInput.placeholder = i18n.modal.add_feed.title_placeholder;
            if (urlLabel) urlLabel.textContent = i18n.modal.add_feed.url_label;
            if (urlInput) urlInput.placeholder = i18n.modal.add_feed.url_placeholder;
            if (iconLabel) iconLabel.textContent = i18n.modal.add_feed.icon_label;
            if (iconInput) iconInput.placeholder = i18n.modal.add_feed.icon_placeholder;
            if (cancelBtn) cancelBtn.textContent = i18n.modal.add_feed.cancel;
            if (confirmBtn) confirmBtn.textContent = i18n.modal.add_feed.confirm;
        }
    }

    // --- State Access for Managers ---

    getState() {
        return this.store.state;
    }

    // --- View Rendering ---

    /**
     * Renders the top-level Category List.
     */
    renderCategories() {
        const state = this.store.state;
        state.view = 'categories';
        state.selectedIndex = 0;
        state.currentCategoryId = null;
        state.filteredFeeds = [];

        state.filteredFeeds = [];

        this.updateSearchPlaceholder(i18n.search.categories);
        this.resetViewClasses();

        contentArea.innerHTML = createCategoryList(state.filteredCategories);

        // Attach listeners for category items
        this.addClickListeners('.category-item', (item) => {
            if (item.id === 'add-new-category-item') return; // Handled separately

            if (item.id === 'favorites-category-item') {
                this.openFavorites();
                return;
            }

            // Handle swipe reveal reset
            if (item.dataset.isOpen === 'true') {
                this.resetSwipe(item);
                return;
            }
            if (item.dataset.wasDragged === 'true') return;

            if (item.dataset.categoryId) {
                this.openCategory(item.dataset.categoryId);
            }
        });

        this.setupAddButtonListeners();
        this.gestureManager.setupListSwipeGestures();
    }

    openFavorites() {
        const state = this.store.state;
        state.feedName = i18n.ui.favorites_title;
        const favorites = Array.from(state.likedArticles.values());
        // Sort by date desc
        favorites.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());

        state.articles = favorites;
        state.view = 'articles';
        state.selectedIndex = 0;

        this.resetViewClasses();
        this.updateSearchPlaceholder(i18n.search.favorites);
        this.renderArticles(favorites);
    }

    toggleLike(article: NewsItem) {
        if (!article.link) return;
        if (this.store.isLiked(article.link)) {
            this.store.removeLike(article.link);
            this.showToast(i18n.toast.removed_favorite);
        } else {
            this.store.addLike(article);
            this.showToast(i18n.toast.added_favorite);
        }
    }

    /**
     * Renders the Feed List for the current category.
     */
    renderFeeds() {
        const state = this.store.state;
        state.view = 'feeds';
        state.selectedIndex = 0;

        const category = state.categories.find(c => c.id === state.currentCategoryId);
        const categoryName = category ? category.name : i18n.feed.default_category;

        this.updateSearchPlaceholder(`${i18n.search.feed_prefix}${categoryName}...`);
        this.resetViewClasses();

        // Calculate unread counts
        const feedsWithCount = state.filteredFeeds.map(feed => {
            const cached = state.feedCache.get(feed.url);
            let count = 0;
            if (cached) {
                count = cached.items.filter(item => !state.readArticles.has(item.link)).length;
            }
            return { ...feed, unreadCount: count };
        });

        contentArea.innerHTML = createFeedList(feedsWithCount);

        this.addClickListeners('.category-item', (item) => {
            if (item.id === 'add-new-feed-item') return;

            if (item.dataset.isOpen === 'true') {
                this.resetSwipe(item);
                return;
            }
            if (item.dataset.wasDragged === 'true') return;

            if (item.dataset.url && item.dataset.name) {
                this.openFeed(item.dataset.url, item.dataset.name);
            }
        });

        this.setupAddButtonListeners();
        this.gestureManager.setupListSwipeGestures();
    }

    /**
     * Renders the List of Articles for a feed.
     */
    renderArticles(articles: NewsItem[]) {
        const state = this.store.state;
        state.view = 'articles';
        state.selectedIndex = 0;

        this.updateSearchPlaceholder(`${i18n.search.feed_prefix}${state.feedName}...`);

        this.resetViewClasses();

        contentArea.innerHTML = createArticleList(articles, state.readArticles);

        this.addClickListeners('.article-item', (item) => {
            this.openArticle(parseInt(item.dataset.index || "0"));
        });
    }

    /**
     * Renders the Reader View for a specific article.
     */
    async renderReader(article: NewsItem, direction: 'left' | 'right' | 'none' = 'none') {
        const state = this.store.state;
        state.view = 'reader';

        this.setLoading(true);
        if (this.readerTimer) clearTimeout(this.readerTimer);

        // Hide search bar in reader mode
        const searchContainer = document.querySelector('.search-container') as HTMLElement;
        if (searchContainer) searchContainer.classList.add('hidden');
        contentArea.classList.add('reader-mode');

        try {
            // Check cache first
            let markdown: string | null = "";
            if (state.articleCache.has(article.link)) {
                markdown = state.articleCache.get(article.link) || "";
            } else {
                markdown = await this.contentService.fetchArticleWithFallback(article);

                state.articleCache.set(article.link, markdown);
                this.store.saveArticleCache(); // Persist to localStorage
            }

            const isLiked = this.store.isLiked(article.link);
            contentArea.innerHTML = await createReaderView(markdown, article.link, isLiked);
            contentArea.scrollTop = 0;

            // Handle Back Button
            const backBtn = document.getElementById('reader-back-btn');
            if (backBtn) {
                backBtn.addEventListener('click', () => {
                    this.goBack();
                });
            }

            // Handle Like Button
            const likeBtn = document.getElementById('reader-like-btn');
            if (likeBtn) {
                likeBtn.addEventListener('click', () => {
                    this.toggleLike(article);
                    const newStatus = this.store.isLiked(article.link);
                    likeBtn.innerHTML = newStatus ? '❤️ Liked' : '🤍 Like';
                    (likeBtn as HTMLElement).style.borderColor = newStatus ? 'red' : 'rgba(255, 255, 255, 0.1)';
                    (likeBtn as HTMLElement).style.background = newStatus ? 'rgba(255, 50, 50, 0.2)' : 'rgba(255, 255, 255, 0.05)';
                });
            }

            // Animate transition
            const readerContent = contentArea.querySelector('.reader-content') as HTMLElement;
            if (readerContent && direction !== 'none') {
                readerContent.classList.add(direction === 'right' ? 'slide-in-right' : 'slide-in-left');
            }

            this.setupReaderInteractions();

            // Auto-preload adjacent articles
            this.readerTimer = setTimeout(() => this.contentService.preloadAdjacentArticles(), 30000);

        } catch (e) {
            contentArea.innerHTML = `< div class="error" > ${i18n.article.failed_load} </div>`;
        }
    }

    // --- Actions & Logic ---

    /**
     * Merges existing articles with fresh ones, removing duplicates by link.
     * Sorts result by pubDate descending.
     */
    private mergeArticles(existing: NewsItem[], fresh: NewsItem[]): NewsItem[] {
        const unique = new Map<string, NewsItem>();
        existing.forEach(item => unique.set(item.link, item));
        fresh.forEach(item => unique.set(item.link, item));

        return Array.from(unique.values()).sort((a, b) => {
            return new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime();
        });
    }

    /**
    /**
     * Refreshes all RSS feeds that are either missing from cache or have expired.
     * Called on app startup to ensure fresh content.
     */
    private async refreshExpiredFeeds(force = false) {
        const state = this.store.state;
        const CACHE_DURATION = 3600 * 1000; // 1 hour
        const now = Date.now();

        // Collect all feeds from all categories
        const allFeeds: Array<{ url: string; name: string }> = [];
        state.categories.forEach(category => {
            category.feeds.forEach(feed => {
                allFeeds.push({ url: feed.url, name: feed.name });
            });
        });

        // Check each feed and refresh if needed
        const refreshPromises = allFeeds.map(async (feed) => {
            const cached = state.feedCache.get(feed.url);

            // Refresh if cache doesn't exist or is expired, or if forced
            if (force || !cached || (now - cached.timestamp >= CACHE_DURATION)) {
                try {
                    // Use electronAPI to fetch (bypasses CORS)
                    const parsedFeed = await window.electronAPI.fetchRSS(feed.url);

                    let merged = parsedFeed;
                    if (cached) {
                        merged = this.mergeArticles(cached.items, parsedFeed);
                    }

                    // Update cache
                    state.feedCache.set(feed.url, {
                        timestamp: now,
                        items: merged
                    });
                } catch (e) {
                    console.error(`${i18n.toast.refresh_failed} ${feed.name}:`, e);
                }
            }
        });

        // Wait for all refreshes to complete
        await Promise.all(refreshPromises);

        // Save the updated cache
        // Save the updated cache
        this.store.saveFeedCache();
    }

    openCategory(categoryId: string) {
        const state = this.store.state;
        const category = state.categories.find(c => c.id === categoryId);
        if (!category) return;

        state.currentCategoryId = categoryId;
        state.filteredFeeds = [...category.feeds];
        this.renderFeeds();
    }

    async openFeed(url: string, name: string) {
        const state = this.store.state;
        state.feedName = name || i18n.feed.default_name;
        this.setLoading(true);

        const CACHE_DURATION = 3600 * 1000; // 1 hour
        const now = Date.now();
        const cached = state.feedCache.get(url);

        // Use cache if valid
        if (cached && (now - cached.timestamp < CACHE_DURATION)) {
            state.articles = cached.items;
            this.renderArticles(state.articles);
            return;
        }

        // Fetch fresh data
        try {
            const newItems = await window.electronAPI.fetchRSS(url);

            let merged = newItems;
            if (cached) {
                merged = this.mergeArticles(cached.items, newItems);
            }

            // Update cache
            state.feedCache.set(url, { timestamp: now, items: merged });
            this.store.saveFeedCache(); // Persist feed cache
            state.articles = merged;
            this.renderArticles(state.articles);
        } catch (e) {
            console.error(e);
            contentArea.innerHTML = '<div class="error">Failed to load articles</div>';
        }
    }

    async openArticle(index: number, direction: 'left' | 'right' | 'none' = 'none') {
        const state = this.store.state;
        state.selectedIndex = index;
        const article = state.articles[index];

        if (article && article.link) {
            this.store.markArticleAsRead(article.link);
            this.renderReader(article, direction);
        }
    }

    // --- Navigation Interface Implementation ---

    navigateUp() {
        const items = contentArea.querySelectorAll('.list-item');
        if (items.length > 0) {
            this.store.state.selectedIndex = Math.max(this.store.state.selectedIndex - 1, 0);
            this.updateSelection();
        }
    }

    navigateDown() {
        const items = contentArea.querySelectorAll('.list-item');
        if (items.length > 0) {
            this.store.state.selectedIndex = Math.min(this.store.state.selectedIndex + 1, items.length - 1);
            this.updateSelection();
        }
    }

    enterSelection() {
        const state = this.store.state;
        const items = contentArea.querySelectorAll('.list-item');
        const item = items[state.selectedIndex] as HTMLElement;
        if (!item) return;

        if (state.view === 'categories') {
            if (item.id === 'add-new-category-item') {
                this.modalManager.showCategoryModal();
            } else if (item.dataset.categoryId) {
                this.openCategory(item.dataset.categoryId);
            }
        } else if (state.view === 'feeds') {
            if (item.id === 'add-new-feed-item') {
                this.modalManager.showFeedModal();
            } else if (item.dataset.url && item.dataset.name) {
                this.openFeed(item.dataset.url, item.dataset.name);
            }
        } else if (state.view === 'articles') {
            this.openArticle(state.selectedIndex);
        }
    }

    goBack() {
        const state = this.store.state;
        if (state.view === 'reader') {
            // Note: openFavorites refreshes the list, renderArticles just shows current list.
            // For consistency, if we are in Favorites, we might want to refresh or just show list.
            if (state.feedName === i18n.ui.favorites_title) {
                this.openFavorites();
            } else {
                this.renderArticles(state.articles);
            }
            const searchInput = document.getElementById('search-input');
            if (searchInput) (searchInput as HTMLInputElement).focus();
        } else if (state.view === 'articles') {
            // Handle Favorites special case: Back from Favorites -> Categories
            if (state.feedName === i18n.ui.favorites_title) {
                this.renderCategories();
            } else {
                this.renderFeeds(); // Back from Feed -> Feed List
            }
            this.resetSearch();
        } else if (state.view === 'feeds') {
            this.renderCategories();
            this.resetSearch();
        }
    }

    scrollReader(amount: number) {
        // Handled directly by KeyboardManager for now, but implemented here if needed
        contentArea.scrollBy({ top: amount, behavior: 'auto' });
    }

    navigateToArticle(delta: number) {
        const state = this.store.state;
        const newIndex = state.selectedIndex + delta;

        if (newIndex >= 0 && newIndex < state.articles.length) {
            const direction = delta > 0 ? 'right' : 'left';
            this.openArticle(newIndex, direction);
        } else {
            const message = newIndex < 0 ? 'Already at the first article' : 'Already at the last article';
            this.showToast(message);
        }
    }

    deleteItem(index: number) {
        const state = this.store.state;

        if (state.view === 'categories') {
            this.deleteCategory(index);
        } else if (state.view === 'feeds') {
            this.deleteFeed(index);
        }
    }

    editItem(index: number) {
        const state = this.store.state;

        if (state.view === 'categories') {
            const category = state.filteredCategories[index];
            if (category) {
                this.modalManager.showCategoryModal({
                    id: category.id,
                    name: category.name,
                    icon: category.icon
                });
            }
        } else if (state.view === 'feeds') {
            const feed = state.filteredFeeds[index];
            if (feed) {
                this.modalManager.showFeedModal({
                    url: feed.url,
                    name: feed.name,
                    icon: feed.icon
                });
            }
        }
    }

    // --- Internal Helpers ---

    private deleteCategory(index: number) {
        const state = this.store.state;
        const categoryToDelete = state.filteredCategories[index];
        const realIndex = state.categories.findIndex(c => c.id === categoryToDelete.id);

        if (confirm(`Delete ${categoryToDelete.name}?`)) {
            this.animateDeletion(index, () => {
                if (realIndex !== -1) {
                    // Cleanup all feeds in this category
                    categoryToDelete.feeds.forEach(feed => {
                        this.cleanupFeedData(feed.url);
                    });

                    state.categories.splice(realIndex, 1);
                    this.store.saveCategories();
                    state.filteredCategories = state.categories; // Reset filter logic simplicity
                    this.adjustSelection(state.filteredCategories.length);
                    this.renderCategories();
                }
            });
        }
    }

    private deleteFeed(index: number) {
        const state = this.store.state;
        if (!state.currentCategoryId) return;

        const category = state.categories.find(c => c.id === state.currentCategoryId);
        if (!category) return;

        const feedToDelete = state.filteredFeeds[index];
        const realIndex = category.feeds.findIndex(f => f.url === feedToDelete.url);

        if (confirm(`Delete ${feedToDelete.name}?`)) {
            this.animateDeletion(index, () => {
                if (realIndex !== -1) {
                    this.cleanupFeedData(feedToDelete.url);

                    category.feeds.splice(realIndex, 1);
                    this.store.saveCategories();

                    state.filteredFeeds = category.feeds;
                    this.adjustSelection(state.filteredFeeds.length);
                    this.renderFeeds();
                }
            });
        }
    }

    private cleanupFeedData(feedUrl: string) {
        const state = this.store.state;
        const cached = state.feedCache.get(feedUrl);

        if (cached) {
            // Remove cached articles for this feed
            cached.items.forEach(item => {
                if (item.link) {
                    // Remove content cache
                    if (state.articleCache.has(item.link)) {
                        state.articleCache.delete(item.link);
                    }
                    // Remove read status
                    if (state.readArticles.has(item.link)) {
                        state.readArticles.delete(item.link);
                    }
                }
            });
            this.store.saveArticleCache();
            this.store.saveReadState();

            state.feedCache.delete(feedUrl);
            this.store.saveFeedCache();
        }
    }

    private animateDeletion(index: number, callback: () => void) {
        const wrapper = document.querySelector(`.list-item-wrapper[data-index="${index + 1}"]`) as HTMLElement;
        if (wrapper) {
            wrapper.style.transition = 'height 0.3s ease, margin-bottom 0.3s ease, opacity 0.3s ease';
            wrapper.style.height = '0px';
            wrapper.style.marginBottom = '0px';
            wrapper.style.opacity = '0';
            setTimeout(callback, 300);
        } else {
            callback();
        }
    }

    private setupModals() {
        // Helper to validate emoji input. Defaults to fallback if invalid or empty.
        const validateIcon = (input: string, fallback: string) => {
            if (!input || !input.trim()) return fallback;
            // Check if input contains at least one emoji character using Unicode property escapes
            try {
                const hasEmoji = /\p{Extended_Pictographic}/u.test(input);
                return hasEmoji ? input.trim() : fallback;
            } catch (e) {
                // Fallback for older environments if regex fails
                return fallback;
            }
        };

        this.modalManager.setupCategoryModal((name, icon, id) => {
            const state = this.store.state;
            const validIcon = validateIcon(icon, "📁");

            if (id) {
                // Edit existing
                const category = state.categories.find(c => c.id === id);
                if (category) {
                    category.name = name;
                    category.icon = validIcon;
                    this.store.saveCategories();

                    // Simple refresh
                    state.filteredCategories = state.categories;
                    if (state.view === 'categories') this.renderCategories();
                }
            } else {
                // Create new
                const newCategory: Category = {
                    id: Date.now().toString(),
                    name,
                    icon: validIcon,
                    feeds: []
                };
                state.categories.push(newCategory);
                this.store.saveCategories();

                state.filteredCategories = state.categories;
                if (state.view === 'categories') {
                    this.renderCategories();
                }
            }
        });

        this.modalManager.setupFeedModal((name, url, icon, originalUrl) => {
            const state = this.store.state;
            const itemIcon = validateIcon(icon, "📰");

            if (!state.currentCategoryId) return;
            const category = state.categories.find(c => c.id === state.currentCategoryId);
            if (!category) return;

            if (originalUrl) {
                // Edit existing
                const feed = category.feeds.find(f => f.url === originalUrl);
                if (feed) {
                    if (feed.url !== url) {
                        this.cleanupFeedData(feed.url);
                    }
                    feed.name = name;
                    feed.url = url;
                    feed.icon = itemIcon;

                    this.store.saveCategories();
                    state.filteredFeeds = [...category.feeds];
                    if (state.view === 'feeds') this.renderFeeds();
                }
            } else {
                // Create new
                const newFeed: RSSFeed = { name, url, icon: itemIcon };

                category.feeds.push(newFeed);
                this.store.saveCategories();

                state.filteredFeeds = [...category.feeds];
                if (state.view === 'feeds') {
                    this.renderFeeds();
                }
            }
        });
    }

    private setupSearch() {
        if (!searchInput) return;

        const backBtn = document.getElementById('header-back-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => {
                this.goBack();
            });
        }

        searchInput.addEventListener('input', (e) => {
            const query = (e.target as HTMLInputElement).value.toLowerCase();
            const state = this.store.state;

            if (state.view === 'categories') {
                state.filteredCategories = state.categories.filter(c =>
                    c.name.toLowerCase().includes(query)
                );
                // Re-rendering clears listeners, so strictly we should re-render fully
                // Optimally we would just diff DOM, but simplified refactor calls main render
                contentArea.innerHTML = createCategoryList(state.filteredCategories);
                this.reattachListeners();

            } else if (state.view === 'feeds') {
                if (state.currentCategoryId) {
                    const cat = state.categories.find(c => c.id === state.currentCategoryId);
                    if (cat) {
                        state.filteredFeeds = cat.feeds.filter(f => f.name.toLowerCase().includes(query));
                        contentArea.innerHTML = createFeedList(state.filteredFeeds);
                        this.reattachListeners();
                    }
                }
            } else if (state.view === 'articles') {
                const filtered = state.articles.filter(a =>
                    (a.title && a.title.toLowerCase().includes(query)) ||
                    (a.contentSnippet && a.contentSnippet.toLowerCase().includes(query))
                );
                this.renderArticles(filtered);
            }
        });
    }

    private setupScrollListener() {
        contentArea.addEventListener('scroll', () => {
            if (this.store.state.view === 'reader') return;

            // Jitter prevention for keyboard
            if (Date.now() - this.lastKeyTime < 500) return;

            const scrollTop = contentArea.scrollTop;
            const maxScroll = contentArea.scrollHeight - contentArea.clientHeight;

            // Ignore elastic scrolling (rubber banding) at top/bottom
            if (scrollTop < 0 || scrollTop > maxScroll) return;

            if (Math.abs(this.lastScrollTop - scrollTop) <= 5) return;

            if (scrollTop > this.lastScrollTop && scrollTop > 60) {
                // Scrolling Down (Drag Up)
                // Hide menu dropdown if open
                const dropdown = document.getElementById('dropdown-menu');
                if (dropdown && !dropdown.classList.contains('hidden')) {
                    dropdown.classList.add('hidden');
                }
            } else {
                // Scrolling Up (Drag Down)
                // Nothing to do for search bar
            }
            this.lastScrollTop = scrollTop;
        });
    }

    // --- Utility Methods ---

    private setupMenuListeners() {
        const menuBtn = document.getElementById('menu-btn');
        const dropdown = document.getElementById('dropdown-menu');
        const exportBtn = document.getElementById('export-btn');
        const importBtn = document.getElementById('import-btn');
        const clearCacheBtn = document.getElementById('clear-cache-btn');
        const quitAppBtn = document.getElementById('quit-app-btn');
        const importInput = document.getElementById('import-input') as HTMLInputElement;

        if (!menuBtn || !dropdown) return;

        // Language Selector
        const languageSelect = document.getElementById('language-select') as HTMLSelectElement;
        if (languageSelect) {
            import('./renderer/locales').then(({ currentLocale }) => {
                languageSelect.value = currentLocale;
            });

            languageSelect.addEventListener('change', (e) => {
                const selectedLang = (e.target as HTMLSelectElement).value;
                localStorage.setItem('app-locale', selectedLang);

                if (dropdown) {
                    dropdown.classList.add('hidden');
                }

                const state = this.store.state;
                sessionStorage.setItem('pre-reload-view', state.view);
                if (state.currentCategoryId) {
                    sessionStorage.setItem('pre-reload-category', state.currentCategoryId);
                }

                const appContainer = document.querySelector('.app-container') as HTMLElement;
                if (appContainer) {
                    appContainer.style.transition = 'opacity 0.3s ease-out';
                    appContainer.style.opacity = '0';

                    setTimeout(() => {
                        window.location.reload();
                    }, 300);
                } else {
                    window.location.reload();
                }
            });

            languageSelect.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        }

        // Back Button
        const headerBackBtn = document.getElementById('header-back-btn');
        if (headerBackBtn) {
            headerBackBtn.addEventListener('click', () => {
                this.goBack();
            });
        }

        // Toggle
        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('hidden');
        });

        // Close on outside click
        document.addEventListener('click', () => {
            if (!dropdown.classList.contains('hidden')) {
                dropdown.classList.add('hidden');
            }
        });

        // Refresh All
        const refreshBtn = document.getElementById('refresh-btn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', async () => {
                dropdown.classList.add('hidden');
                await this.refreshExpiredFeeds(true);
                if (this.store.state.view === 'feeds') {
                    this.renderFeeds();
                }
                this.showToast(i18n.toast.feeds_updated);
            });
        }

        // Export
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                this.dataManager.exportData(this.store.state.categories);
            });
        }

        // Import
        if (importBtn && importInput) {
            importBtn.addEventListener('click', () => {
                importInput.click();
            });

            importInput.addEventListener('change', async (e) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (file) {
                    if (confirm(i18n.dialog.import_confirm)) {
                        try {
                            const newCategories = await this.dataManager.importData(file);
                            this.store.state.categories = newCategories;
                            this.store.saveCategories();

                            // Clear filters and reset view
                            this.store.state.filteredCategories = newCategories;
                            this.store.state.currentCategoryId = null;

                            // Force refresh by going to categories view
                            this.renderCategories();

                            this.showToast(i18n.toast.import_success);
                        } catch (err) {
                            console.error(err);
                            this.showToast(i18n.toast.import_failed + ': ' + err);
                        }
                    }
                    importInput.value = ''; // Reset
                }
            });
        }

        // Clear Cache
        if (clearCacheBtn) {
            clearCacheBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to clear cache? Liked articles will be preserved.')) {
                    this.store.clearCache();
                    this.showToast('Cache cleared successfully');

                    // Refresh current view
                    const state = this.store.state;
                    if (state.view === 'categories') this.renderCategories();
                    else if (state.view === 'feeds') this.renderFeeds();
                    else if (state.view === 'articles') this.renderArticles(state.articles);
                }
            });
        }

        // Quit App
        if (quitAppBtn) {
            quitAppBtn.addEventListener('click', () => {
                window.electronAPI.quitApp();
            });
        }
    }


    private setLoading(loading: boolean) {
        if (loading) {
            contentArea.innerHTML = `
            <div class="skeleton-container">
                <div class="skeleton-header">
                    <div class="skeleton-title skeleton-pulse"></div>
                    <div class="skeleton-meta skeleton-pulse"></div>
                </div>
                <div class="skeleton-content">
                    <div class="skeleton-line skeleton-pulse"></div>
                    <div class="skeleton-line skeleton-pulse"></div>
                    <div class="skeleton-line skeleton-pulse"></div>
                    <div class="skeleton-line skeleton-pulse" style="width: 80%"></div>
                    
                    <div class="skeleton-image skeleton-pulse"></div>
                    
                    <div class="skeleton-line skeleton-pulse"></div>
                    <div class="skeleton-line skeleton-pulse"></div>
                    <div class="skeleton-line skeleton-pulse"></div>
                    <div class="skeleton-line skeleton-pulse" style="width: 60%"></div>
                </div>
            </div>
        `;
        }
    }

    private updateSelection() {
        const items = contentArea.querySelectorAll('.list-item');
        items.forEach((item, index) => {
            if (index === this.store.state.selectedIndex) {
                item.classList.add('selected');
                item.scrollIntoView({ block: 'center', behavior: 'auto' });
            } else {
                item.classList.remove('selected');
            }
        });
    }

    private showToast(message: string) {
        const existingToast = document.querySelector('.toast-notification');
        if (existingToast) existingToast.remove();

        const toast = document.createElement('div');
        toast.className = 'toast-notification';
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 2000);
    }

    private resetViewClasses() {
        const searchContainer = document.querySelector('.search-container') as HTMLElement;
        if (searchContainer) {
            searchContainer.style.display = 'block';
            searchContainer.classList.remove('hidden');
        }
        contentArea.classList.remove('reader-mode');
        contentArea.classList.remove('fullscreen');
        this.updateHeaderBackButton();
    }

    private updateHeaderBackButton() {
        const btn = document.getElementById('header-back-btn');
        if (!btn) return;

        const state = this.store.state;
        if (state.view === 'categories') {
            btn.classList.add('hidden');
        } else {
            btn.classList.remove('hidden');
        }
    }

    private updateSearchPlaceholder(text: string) {
        if (searchInput) searchInput.placeholder = text;
        if (searchInput) searchInput.value = "";
    }

    private resetSearch() {
        if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
        }
    }

    private resetSwipe(item: HTMLElement) {
        item.style.transform = 'translateX(0px)';
        item.dataset.isOpen = 'false';
    }

    private adjustSelection(length: number) {
        if (this.store.state.selectedIndex >= length) {
            this.store.state.selectedIndex = Math.max(0, length - 1);
        }
    }

    private setupAddButtonListeners() {
        // Wire up the dynamic buttons to the Modal Manager
        const addCat = document.getElementById('add-new-category-item');
        if (addCat) {
            addCat.addEventListener('click', (e) => {
                e.stopPropagation();
                this.modalManager.showCategoryModal(); // Create mode
                this.store.state.selectedIndex = 0;
                this.updateSelection();
            });
        }

        const addFeed = document.getElementById('add-new-feed-item');
        if (addFeed) {
            addFeed.addEventListener('click', (e) => {
                e.stopPropagation();
                this.modalManager.showFeedModal(); // Create mode
                this.store.state.selectedIndex = 0;
                this.updateSelection();
            });
        }
    }

    private setupReaderInteractions() {
        this.setupExternalLinks();
        // Setup View Source button
        const sourceBtn = contentArea.querySelector('.view-source-btn') as HTMLElement;
        if (sourceBtn) {
            sourceBtn.addEventListener('click', () => {
                const url = sourceBtn.dataset.url;
                if (url) window.electronAPI.openExternal(url);
            });
        }
    }

    private setupExternalLinks() {
        const links = contentArea.querySelectorAll('.reader-content a');
        links.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const url = (link as HTMLAnchorElement).href;
                if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
                    window.electronAPI.openExternal(url);
                }
            });
        });
    }

    private addClickListeners(selector: string, callback: (item: HTMLElement) => void) {
        document.querySelectorAll(selector).forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt((item as HTMLElement).dataset.index || "0");
                this.store.state.selectedIndex = index;
                this.updateSelection();
                callback(item as HTMLElement);
            });
        });
    }

    private reattachListeners() {
        // Simplified re-attachment logic used by Search
        if (this.store.state.view === 'categories') {
            this.addClickListeners('.category-item', (item) => {
                if (item.id === 'add-new-category-item') return;
                if (item.dataset.categoryId) this.openCategory(item.dataset.categoryId);
            });
            this.setupAddButtonListeners();
        } else if (this.store.state.view === 'feeds') {
            this.addClickListeners('.category-item', (item) => {
                if (item.id === 'add-new-feed-item') return;
                if (item.classList.contains('category-item') && item.dataset.url && item.dataset.name) {
                    this.openFeed(item.dataset.url, item.dataset.name);
                }
            });
            this.setupAddButtonListeners();
        }
    }

}

new App();
