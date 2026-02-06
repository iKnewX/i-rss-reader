import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";
import { NodeHtmlMarkdown } from "node-html-markdown";

const nhm = new NodeHtmlMarkdown();

export async function parseArticle(url: string, titleFallback: string): Promise<string | null> {
    try {
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:147.0) Gecko/20100101 Firefox/147.0',
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch article: ${response.statusText}`);
        }
        const html = await response.text();

        const { document } = parseHTML(html) as unknown as Window;

        // Pre-process DOM to remove placeholder images before Readability
        const images = document.querySelectorAll('img');
        images.forEach(img => {
            const src = img.getAttribute('src');
            if (src && (src.includes('placeholder') || src.includes('grey-placeholder'))) {
                img.remove();
            }
        });

        const reader = new Readability(document as unknown as Document);
        const article = reader.parse();

        if (article && article.content) {
            // Translate HTML to Markdown
            const markdownContent = nhm.translate(article.content);
            return `# ${article.title || titleFallback}\n\n${markdownContent}`;
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error parsing article:", error);
        return null;
    }
}
