import { AppController } from "../interfaces";

type SwipeState = 'closed' | 'delete-open' | 'edit-open';

export class GestureManager {
    private controller: AppController;

    constructor(controller: AppController) {
        this.controller = controller;
    }

    setupListSwipeGestures() {
        // Delete button clicks
        document.querySelectorAll('.delete-action').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const indexString = (btn as HTMLElement).dataset.index;
                if (indexString) {
                    this.controller.deleteItem(parseInt(indexString));
                }
            });
        });

        // Edit button clicks
        document.querySelectorAll('.edit-action').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const indexString = (btn as HTMLElement).dataset.index;
                if (indexString && this.controller.editItem) {
                    this.controller.editItem(parseInt(indexString));
                }
            });
        });

        // List item swipes
        document.querySelectorAll('.list-item-wrapper').forEach(wrapper => {
            const item = wrapper.querySelector('.list-item') as HTMLElement;
            const deleteBtn = wrapper.querySelector('.delete-action') as HTMLElement;
            const editBtn = wrapper.querySelector('.edit-action') as HTMLElement;

            if (!item) return;

            // Skip if no actions available (e.g. "Add New" button)
            if (!deleteBtn && !editBtn) return;

            item.ondragstart = (e) => e.preventDefault();

            // Wheel / Trackpad Swipe
            this.setupWheelSwipe(wrapper as HTMLElement, item, deleteBtn, editBtn);

            // Touch / Pointer Swipe
            this.setupPointerSwipe(item, deleteBtn, editBtn);
        });
    }

    private setupWheelSwipe(wrapper: HTMLElement, item: HTMLElement, deleteBtn: HTMLElement | null, editBtn: HTMLElement | null) {
        wrapper.addEventListener('wheel', (evt) => {
            const e = evt as WheelEvent;
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 10) {
                if (e.deltaX > 0) {
                    // Swipe Left (Show Delete)
                    e.preventDefault();
                    this.setSwipeState(item, deleteBtn, editBtn, 'delete-open');
                } else if (e.deltaX < -10) {
                    // Swipe Right (Show Edit)
                    e.preventDefault();
                    this.setSwipeState(item, deleteBtn, editBtn, 'edit-open');
                }
            }
        }, { passive: false });
    }

    private setupPointerSwipe(item: HTMLElement, deleteBtn: HTMLElement | null, editBtn: HTMLElement | null) {
        let startX = 0;
        let isDragging = false;

        item.addEventListener('pointerdown', (e) => {
            // Close other open items
            this.closeAllSwipes(item);

            startX = e.clientX;
            isDragging = true;
            item.setPointerCapture(e.pointerId);

            // Remove transitions during drag for immediate feedback
            item.style.transition = 'none';
            if (deleteBtn) deleteBtn.style.transition = 'none';
            if (editBtn) editBtn.style.transition = 'none';
        });

        item.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const diff = e.clientX - startX;
            // Limit drag range (-100px to 100px)
            if (diff > -100 && diff < 100) {
                this.applyTransform(item, deleteBtn, editBtn, diff);
            }
        });

        item.addEventListener('pointerup', (e) => {
            if (!isDragging) return;
            isDragging = false;
            item.releasePointerCapture(e.pointerId);

            // Restore transitions
            item.style.transition = 'transform 0.2s ease-out';
            if (deleteBtn) deleteBtn.style.transition = 'transform 0.2s ease-out';
            if (editBtn) editBtn.style.transition = 'transform 0.2s ease-out';

            const diff = e.clientX - startX;

            // Threshold logic
            if (diff < -40) {
                this.setSwipeState(item, deleteBtn, editBtn, 'delete-open');
            } else if (diff > 40) {
                this.setSwipeState(item, deleteBtn, editBtn, 'edit-open');
            } else {
                this.setSwipeState(item, deleteBtn, editBtn, 'closed');
            }
        });
    }

    private applyTransform(item: HTMLElement, deleteBtn: HTMLElement | null, editBtn: HTMLElement | null, offset: number) {
        item.style.transform = `translateX(${offset}px)`;
        // Buttons move with the item (since they are sticky or absolute)
        // Note: Styles for action buttons need to ensure they move appropriately.
        // Assuming edit-action is left:-80px, delete-action is right:0(left:100%).
        // Moving item right (diff > 0) exposes Edit (left).
        // Moving item left (diff < 0) exposes Delete (right).
        // If we move wrapping container, it's easier, but here we move item.

        // Wait, current CSS structure:
        // .delete-action { left: 100% }
        // .edit-action { right: 100% }
        // .list-item-wrapper { overflow: hidden }
        // .list-item { z-index: 1 }

        // If we translateX the item, we reveal what's underneath? No, buttons have z-index: 1 too.
        // But Wrapper has overflow hidden.
        // We need to move the buttons ALONG with the item so they come into view?

        // Pre-existing logic was: deleteBtn.style.transform = translateX(offset).
        // If offset is -80px (move left), deleteBtn (at 100%) moves left by 80px -> comes into view.
        // Correct.

        if (deleteBtn) deleteBtn.style.transform = `translateX(${offset}px)`;
        if (editBtn) editBtn.style.transform = `translateX(${offset}px)`;
    }

    private setSwipeState(item: HTMLElement, deleteBtn: HTMLElement | null, editBtn: HTMLElement | null, state: SwipeState) {
        let offset = 0;
        if (state === 'delete-open') offset = -80;
        if (state === 'edit-open') offset = 80;

        this.applyTransform(item, deleteBtn, editBtn, offset);
        item.dataset.swipeState = state;
        item.dataset.isOpen = state === 'closed' ? 'false' : 'true';
    }

    private closeAllSwipes(currentItem: HTMLElement) {
        document.querySelectorAll('.list-item[data-is-open="true"]').forEach((other: Element) => {
            if (other !== currentItem) {
                const wrapper = other.closest('.list-item-wrapper');
                const del = wrapper?.querySelector('.delete-action') as HTMLElement;
                const edit = wrapper?.querySelector('.edit-action') as HTMLElement;

                this.applyTransform(other as HTMLElement, del, edit, 0);
                (other as HTMLElement).dataset.isOpen = 'false';
                (other as HTMLElement).dataset.swipeState = 'closed';
            }
        });
    }

    setupReaderNavigation(onNavigate: (delta: number) => void) {
        const contentArea = document.querySelector('.content-area');
        if (!contentArea) return;

        let lastKeyTime = 0;

        contentArea.addEventListener('wheel', (evt) => {
            if (!contentArea.classList.contains('reader-mode')) return;

            const e = evt as WheelEvent;
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 30) {
                if (Date.now() - lastKeyTime < 1000) return;
                lastKeyTime = Date.now();

                if (e.deltaX > 0) onNavigate(1); // Next
                else onNavigate(-1); // Prev
            }
        }, { passive: true });
    }
}
