import { Category } from "../../shared/types";

export class DataPersistenceManager {

    exportData(categories: Category[]) {
        const dataStr = JSON.stringify(categories, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `rss-reader-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();

        // Cleanup
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async importData(file: File): Promise<Category[]> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const json = JSON.parse(e.target?.result as string);
                    // Basic validation: Check if it looks like an array of Categories
                    if (Array.isArray(json) && (json.length === 0 || 'id' in json[0])) {
                        resolve(json as Category[]);
                    } else {
                        reject(new Error("Invalid data format. Expected an array of categories."));
                    }
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(new Error("Failed to read file"));
            reader.readAsText(file);
        });
    }
}
