import { RSSFeed } from "../../shared/types";
import { i18n } from "../locales";

export function createFeedList(feeds: (RSSFeed & { unreadCount?: number })[]): string {
  return `
    <div class="list-container">
      <!-- Add New Feed Item (Always First) -->
      <div class="list-item-wrapper" data-index="0">
        <div class="list-item category-item selected" id="add-new-feed-item" data-index="0">
          <span class="icon">➕</span>
          <span class="title">${i18n.feed.add_new}</span>
        </div>
      </div>

      ${feeds.map((feed, index) => `
        <div class="list-item-wrapper" data-index="${index + 1}">
          <div class="list-item category-item" data-index="${index + 1}" data-url="${feed.url}" data-name="${feed.name}">
            <span class="icon">${feed.icon}</span>
            <span class="title" style="flex:1;">${feed.name}</span>
             ${feed.unreadCount && feed.unreadCount > 0 ? `<div class="unread-badge">${feed.unreadCount}</div>` : ''}
          </div>
          <div class="edit-action" data-index="${index}" aria-label="Edit">✏️</div>
          <div class="delete-action" data-index="${index}" aria-label="Delete">🗑️</div>
        </div>
      `).join('')}
    </div>`;
}
