import { AppController } from "../interfaces";

export class KeyboardManager {
    private controller: AppController;
    private searchInput: HTMLInputElement | null;
    private contentArea: HTMLElement | null;

    constructor(controller: AppController) {
        this.controller = controller;
        this.searchInput = document.getElementById('search-input') as HTMLInputElement;
        this.contentArea = document.querySelector('.content-area') as HTMLElement;
    }

    setupGlobalListeners() {
        if (this.searchInput) this.searchInput.focus();

        document.addEventListener('keydown', (e) => {
            // Update last key time in controller/store if needed for jitter prevention
            // For now, we assume controller handles its own state or we pass a callback if strictly needed

            const state = this.controller.getState();

            // Handle scrolling and navigation in reader view
            if (state.view === 'reader') {
                this.handleReaderKeys(e);
            }
            // Handle navigation in lists
            else {
                this.handleListKeys(e);
            }

            // Handle Escape
            if (e.key === 'Escape') {
                this.controller.goBack();
            }
        });
    }

    private handleReaderKeys(e: KeyboardEvent) {
        if (!this.contentArea) return;

        if (e.key === 'ArrowDown') {
            this.contentArea.scrollBy({ top: 50, behavior: 'auto' });
            e.preventDefault();
        } else if (e.key === 'ArrowUp') {
            this.contentArea.scrollBy({ top: -50, behavior: 'auto' });
            e.preventDefault();
        } else if (e.key === 'ArrowLeft') {
            this.controller.navigateToArticle(-1); // Delta -1
            e.preventDefault();
        } else if (e.key === 'ArrowRight') {
            this.controller.navigateToArticle(1); // Delta +1
            e.preventDefault();
        }
    }

    private handleListKeys(e: KeyboardEvent) {
        if (!this.contentArea) return;

        const items = this.contentArea.querySelectorAll('.list-item');
        if (items.length === 0) return;

        if (e.key === 'ArrowDown') {
            this.controller.navigateDown();
            e.preventDefault();
        } else if (e.key === 'ArrowUp') {
            this.controller.navigateUp();
            e.preventDefault();
        } else if (e.key === 'Enter') {
            this.controller.enterSelection();
            e.preventDefault();
        }
    }
}
