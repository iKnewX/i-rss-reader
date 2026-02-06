import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { i18n } from "../locales";

export async function createReaderView(markdown: string, sourceUrl?: string, isLiked = false): Promise<string> {
  const htmlContent = DOMPurify.sanitize(await marked(markdown));

  const likeButton = `
    <button id="reader-like-btn" class="like-btn" style="
        background: ${isLiked ? 'rgba(255, 50, 50, 0.2)' : 'rgba(255, 255, 255, 0.05)'};
        border: 1px solid ${isLiked ? 'red' : 'rgba(255, 255, 255, 0.1)'};
        color: white;
        padding: 6px 16px;
        border-radius: 20px;
        cursor: pointer;
        font-size: 0.9rem;
        transition: all 0.2s;
        display: flex;
        align-items: center;
        gap: 6px;
    ">
        ${isLiked ? i18n.article.liked : i18n.article.like}
    </button>
  `;

  const actionToolbar = `
        <div class="reader-actions" style="display: flex; justify-content: space-between; padding: 10px 40px; align-items: center;">
            <button id="reader-back-btn" class="view-source-btn" style="background: rgba(255, 255, 255, 0.05); border-color: rgba(255, 255, 255, 0.1)">
                ⬅ ${i18n.article.back}
            </button>
            ${likeButton}
        </div>
    `;

  const sourceButton = sourceUrl
    ? `<div class="article-source-footer">
             <button class="view-source-btn" data-url="${sourceUrl}">
               <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                 <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                 <polyline points="15 3 21 3 21 9"></polyline>
                 <line x1="10" y1="14" x2="21" y2="3"></line>
               </svg>
               ${i18n.article.view_original}
             </button>
           </div>`
    : '';

  return `${actionToolbar}<div class="reader-content markdown-body">${htmlContent}</div>${sourceButton}`;
}
