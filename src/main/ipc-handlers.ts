import { ipcMain, app } from 'electron';
import { parseFeed } from '@rowanmanning/feed-parser';
import { parseArticle } from './services/article-parser';

export function registerIpcHandlers() {
    // RSS Handler
    ipcMain.handle('rss:fetch', async (event, url) => {
        try {
            const response = await fetch(url);
            const xml = await response.text();
            const feed = await parseFeed(xml);

            // Convert to compatible format
            // Note: Returns all items present in the feed (no limit).
            // Content snippet returned in full.
            // Full content is preserved.
            return feed.items.map(item => ({
                title: item.title,
                link: item.url,
                pubDate: item.published,
                contentSnippet: item.description || '',
                content: item.content || item.description || ''
            }));
        } catch (error) {
            console.error('Error fetching RSS:', error);
            return [];
        }
    });

    // Article Handler
    ipcMain.handle('article:fetch', async (event, url, title) => {
        return await parseArticle(url, title);
    });

    // Open External URL Handler
    ipcMain.handle('open:external', async (event, url) => {
        const { shell } = await import('electron');
        await shell.openExternal(url);
    });

    // App Quit Handler
    ipcMain.on('app:quit', () => {
        app.quit();
    });
}
