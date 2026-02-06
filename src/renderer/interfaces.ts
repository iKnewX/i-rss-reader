export interface AppController {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getState(): any; // Typing 'any' for AppState to avoid complex circular imports for now, or we can import AppState if we move it to shared
    navigateUp(): void;
    navigateDown(): void;
    enterSelection(): void;
    goBack(): void;

    // For Reader navigation
    scrollReader(amount: number): void;
    navigateToArticle(delta: number): void;

    // Actions
    deleteItem(index: number): void;
    editItem(index: number): void;
}
