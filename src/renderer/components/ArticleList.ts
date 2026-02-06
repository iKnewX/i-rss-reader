import { NewsItem } from "../../shared/types";

export function createArticleList(articles: NewsItem[], readArticles: Set<string>): string {
  return `<div class="list-container">
    ${articles.map((item, index) => {
    const date = new Date(item.pubDate);
    const dateStr = date.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' }) + ' ' + date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
    return `
      <div class="list-item article-item ${index === 0 ? 'selected' : ''} ${!readArticles.has(item.link) ? 'unread' : ''}" data-index="${index}">
        <div class="article-title">${item.title}</div>
        <div class="article-date" style="font-size: 0.8rem; color: var(--text-secondary); margin-left: 12px; white-space: nowrap; flex-shrink: 0;">${dateStr}</div>
      </div>
    `}).join('')}
  </div>`;
}
