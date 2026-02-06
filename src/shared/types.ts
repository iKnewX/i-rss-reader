export interface NewsItem {
    title: string;
    link: string;
    pubDate: string;
    contentSnippet?: string;
    content?: string;
    guid?: string;
}

export interface RSSFeed {
    name: string;
    url: string;
    icon: string;
}

export interface Category {
    id: string;
    name: string;
    icon: string;
    feeds: RSSFeed[];
}

export type ViewState = 'categories' | 'feeds' | 'articles' | 'reader';
