import { i18n } from '../locales';

export class ModalManager {
    private editCategoryId: string | null = null;
    private editFeedUrl: string | null = null;

    setupCategoryModal(onConfirm: (name: string, icon: string, id: string | null) => void) {
        const modal = document.getElementById('add-category-modal') as HTMLDialogElement;
        const cancelBtn = document.getElementById('cancel-add-category-btn');
        const form = document.getElementById('add-category-form') as HTMLFormElement;
        const titleEl = modal?.querySelector('h2');

        if (cancelBtn && modal) {
            cancelBtn.addEventListener('click', () => {
                modal.close();
                form.reset();
                this.editCategoryId = null;
            });
        }

        if (form && modal) {
            form.addEventListener('submit', () => {
                const titleInput = document.getElementById('category-title') as HTMLInputElement;
                const iconInput = document.getElementById('category-icon') as HTMLInputElement;

                onConfirm(titleInput.value, iconInput.value, this.editCategoryId);
                form.reset();
                this.editCategoryId = null;
                if (titleEl) titleEl.textContent = i18n.modal.add_category.title;
            });
        }
    }

    setupFeedModal(onConfirm: (name: string, url: string, icon: string, originalUrl: string | null) => void) {
        const modal = document.getElementById('add-feed-modal') as HTMLDialogElement;
        const cancelBtn = document.getElementById('cancel-add-btn');
        const form = document.getElementById('add-feed-form') as HTMLFormElement;
        const titleEl = modal?.querySelector('h2');

        if (cancelBtn && modal) {
            cancelBtn.addEventListener('click', () => {
                modal.close();
                form.reset();
                this.editFeedUrl = null;
            });
        }

        if (form && modal) {
            form.addEventListener('submit', () => {
                const titleInput = document.getElementById('feed-title') as HTMLInputElement;
                const urlInput = document.getElementById('feed-url') as HTMLInputElement;
                const iconInput = document.getElementById('feed-icon') as HTMLInputElement;

                onConfirm(titleInput.value, urlInput.value, iconInput.value, this.editFeedUrl);
                form.reset();
                this.editFeedUrl = null;
                if (titleEl) titleEl.textContent = i18n.modal.add_feed.title;
            });
        }
    }

    showCategoryModal(data?: { id: string, name: string, icon: string }) {
        const modal = document.getElementById('add-category-modal') as HTMLDialogElement;
        const form = document.getElementById('add-category-form') as HTMLFormElement;
        const titleEl = modal?.querySelector('h2');
        if (!modal) return;

        form.reset();

        if (data) {
            this.editCategoryId = data.id;
            (document.getElementById('category-title') as HTMLInputElement).value = data.name;
            (document.getElementById('category-icon') as HTMLInputElement).value = data.icon;
            if (titleEl) titleEl.textContent = i18n.modal.add_category.edit_title;
        } else {
            this.editCategoryId = null;
            if (titleEl) titleEl.textContent = i18n.modal.add_category.title;
        }
        modal.showModal();
    }

    showFeedModal(data?: { url: string, name: string, icon: string }) {
        const modal = document.getElementById('add-feed-modal') as HTMLDialogElement;
        const form = document.getElementById('add-feed-form') as HTMLFormElement;
        const titleEl = modal?.querySelector('h2');
        if (!modal) return;

        form.reset();

        if (data) {
            this.editFeedUrl = data.url;
            (document.getElementById('feed-title') as HTMLInputElement).value = data.name;
            (document.getElementById('feed-url') as HTMLInputElement).value = data.url;
            (document.getElementById('feed-icon') as HTMLInputElement).value = data.icon;
            if (titleEl) titleEl.textContent = i18n.modal.add_feed.edit_title;
        } else {
            this.editFeedUrl = null;
            if (titleEl) titleEl.textContent = i18n.modal.add_feed.title;
        }
        modal.showModal();
    }
}
