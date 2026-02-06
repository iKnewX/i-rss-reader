import { Category } from "../../shared/types";
import { i18n } from "../locales";

export function createCategoryList(categories: Category[]): string {
  return `
    <div class="list-container">
      <!-- Add New Category Item (Always First) -->
      <div class="list-item-wrapper" data-index="0">
        <div class="list-item category-item selected" id="add-new-category-item" data-index="0">
          <span class="icon">➕</span>
          <span class="title">${i18n.category.add_new}</span>
        </div>
      </div>

      <!-- Favorites Item (Second) -->
      <div class="list-item-wrapper" data-index="1">
        <div class="list-item category-item" id="favorites-category-item" data-index="1">
          <span class="icon">❤️</span>
          <span class="title">${i18n.category.favorites}</span>
        </div>
      </div>

      ${categories.map((category, index) => `
        <div class="list-item-wrapper" data-index="${index + 2}">
          <div class="list-item category-item" data-index="${index + 2}" data-category-id="${category.id}">
            <span class="icon">${category.icon}</span>
            <div class="category-info">
              <span class="title">${category.name}</span>
              <span class="feed-count">${category.feeds.length}${i18n.category.feeds_count_suffix}</span>
            </div>
          </div>
          <div class="edit-action" data-index="${index}" aria-label="Edit">✏️</div>
          <div class="delete-action" data-index="${index}" aria-label="Delete">🗑️</div>
        </div>
      `).join('')}
    </div>`;
}
