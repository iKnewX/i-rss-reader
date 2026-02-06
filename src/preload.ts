import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
    fetchRSS: (url: string) => ipcRenderer.invoke('rss:fetch', url),
    fetchArticle: (url: string, title: string) => ipcRenderer.invoke('article:fetch', url, title),
    openExternal: (url: string) => ipcRenderer.invoke('open:external', url),
    quitApp: () => ipcRenderer.send('app:quit'),
});
