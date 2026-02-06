import { i18n as en } from './en';
import { i18n as zhCN } from './zh-CN';
import { i18n as zhTW } from './zh-TW';
import { i18n as ja } from './ja';

// Check localStorage first, then fall back to browser language detection
const savedLocale = localStorage.getItem('app-locale');

let selectedLocale: 'en' | 'zh-CN' | 'zh-TW' | 'ja';
let selectedI18n: typeof en;

if (savedLocale) {
    // Use saved preference
    if (savedLocale === 'zh-TW') {
        selectedLocale = 'zh-TW';
        selectedI18n = zhTW;
    } else if (savedLocale === 'zh-CN') {
        selectedLocale = 'zh-CN';
        selectedI18n = zhCN;
    } else if (savedLocale === 'ja') {
        selectedLocale = 'ja';
        selectedI18n = ja;
    } else {
        selectedLocale = 'en';
        selectedI18n = en;
    }
} else {
    // Auto-detect from browser language
    const browserLang = navigator.language.toLowerCase();

    if (browserLang.startsWith('zh-tw') || browserLang.startsWith('zh-hk')) {
        // Traditional Chinese (Taiwan, Hong Kong)
        selectedLocale = 'zh-TW';
        selectedI18n = zhTW;
    } else if (browserLang.startsWith('zh')) {
        // Simplified Chinese (default for other Chinese variants)
        selectedLocale = 'zh-CN';
        selectedI18n = zhCN;
    } else if (browserLang.startsWith('ja')) {
        // Japanese
        selectedLocale = 'ja';
        selectedI18n = ja;
    } else {
        // English (default)
        selectedLocale = 'en';
        selectedI18n = en;
    }
}

export const i18n = selectedI18n;
export const currentLocale = selectedLocale;
