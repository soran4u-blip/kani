import { SupportedLanguage } from './types.js';

export interface UIStrings {
  appTitle: string;
  languageName: string;
  switchLanguage: string;
  aiDisclosureBadge: string;
  authTitle: string;
  authSubtitle: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  ageConfirmLabel: string;
  aiConsentLabel: string;
  continueButton: string;
  meetTitle: string;
  meetSubtitle: string;
  meetButton: string;
  worldGreetingLabel: string;
  worldStartChat: string;
  worldOpenNotebook: string;
  worldDailyActivity: string;
  chatPlaceholder: string;
  chatSend: string;
  chatSuggestedTitle: string;
  chatReportButton: string;
  chatReportedToast: string;
  voicePlaceholder: string;
  voiceListening: string;
  voiceTranscript: string;
  notebookTitle: string;
  notebookSubtitle: string;
  notebookPauseLabel: string;
  notebookAddPlaceholder: string;
  notebookAddButton: string;
  notebookEmpty: string;
  notebookDelete: string;
  notifTitle: string;
  notifSubtitle: string;
  notifAllow: string;
  notifSkip: string;
  back: string;
  readingTitle: string;
  typing: string;
  /** "{n}" and "{total}" are replaced. */
  readingProgress: string;
  readingError: string;
  retry: string;
  matchEyebrow: string;
  /** "{character}" is replaced. */
  matchTitle: string;
  matchMemoriesNote: string;
  paywallTitle: string;
  paywallSubtitle: string;
  paywallComingSoon: string;
  paywallCurrent: string;
  paywallContinueFree: string;
}

export const UI_STRINGS: Record<SupportedLanguage, UIStrings> = {
  ckb: {
    appTitle: 'هاوڕێ',
    languageName: 'کوردی (سۆرانی)',
    switchLanguage: 'English',
    aiDisclosureBadge: 'هۆشی دەستکرد • تایبەت بە تەمەنی ١٨+',
    authTitle: 'بەخێربێیت بۆ لای هاوڕێ',
    authSubtitle: 'ڕۆحێکی بچووکی چیاکان کە بە سۆرانی گوێت لێ دەگرێت و لە ژیانی ڕۆژانەتدا لەگەڵتە.',
    displayNameLabel: 'ناوت چییە؟',
    displayNamePlaceholder: 'ناوەکەت بنووسە (بۆ نموونە: سۆران)',
    ageConfirmLabel: 'دڵنیای دەکەمەوە کە تەمەنم ١٨ ساڵ یان زیاترە.',
    aiConsentLabel: 'تێدەگەم کە ئەمە کارەکتەرێکی هۆشی دەستکردە و خۆم بڕیار دەدەم چی لەبیر بمێنێت.',
    continueButton: 'دەست پێ بکە',
    meetTitle: 'هاوڕێ بناسە',
    meetSubtitle: 'هاوڕێ ئارامت دەکاتەوە و لە ژیانی ڕۆژانەتدا یارمەتیت دەدات.',
    meetButton: 'هاوڕێ بناسە',
    worldGreetingLabel: 'لە دۆڵەکەدا',
    worldStartChat: 'دەستپێکردنی گفتوگۆ',
    worldOpenNotebook: 'دەفتەری یادەوەری',
    worldDailyActivity: 'چالاکی ئەمڕۆ',
    chatPlaceholder: 'بە سۆرانی یان ئینگلیزی بنووسە...',
    chatSend: 'ناردن',
    chatSuggestedTitle: 'بابەتی پێشنیارکراو',
    chatReportButton: 'ڕاپۆرت',
    chatReportedToast: 'سوپاس، ڕاپۆرتەکەت تۆمارکرا.',
    voicePlaceholder: 'قسە بکە بۆ نووسین...',
    voiceListening: 'گوێ دەگرم...',
    voiceTranscript: 'دەقی دەنگ (پێش ناردن دەتوانیت دەستکاری بکەیت)',
    notebookTitle: 'دەفتەری یادەوەری',
    notebookSubtitle: 'هەموو ئەوەی لەبارەتەوە لەبیر ماوە لێرە دیارە. هەر کاتێک بتەوێت دەستکاری بکە یان بیسڕەوە.',
    notebookPauseLabel: 'وەستاندنی یادەوەری نوێ',
    notebookAddPlaceholder: 'یادەوەرییەکی نوێ زیاد بکە',
    notebookAddButton: 'زیادکردن',
    notebookEmpty: 'هێشتا هیچ یادەوەرییەک تۆمار نەکراوە.',
    notebookDelete: 'سڕینەوە',
    notifTitle: 'دەتەوێت جاروبار هاوڕێ خۆی نامەت بۆ بنێرێت؟',
    notifSubtitle: 'هاوڕێ بە نەرمی هەواڵت دەپرسێت، بۆیە پێویست ناکات خۆت بیرت بێت.',
    notifAllow: 'ڕێگەپێدان بە ئاگادارکردنەوە',
    notifSkip: 'ئێستا نا',
    back: 'گەڕانەوە',
    readingTitle: 'ناسینی یەکتر',
    typing: 'هاوڕێ دەنووسێت...',
    readingProgress: '{n} لە {total}',
    readingError: 'نەتوانرا وەڵامەکانت پاشەکەوت بکرێن. پەیوەندییەکەت بپشکنە و دووبارە هەوڵ بدەرەوە.',
    retry: 'دووبارە هەوڵ بدەرەوە',
    matchEyebrow: 'ئەنجامی ناسینەکەت',
    matchTitle: '{character} گونجاوترینە بۆ تۆ',
    matchMemoriesNote: 'چەند شتێکم لە دەفتەری یادەوەریدا تۆمار کرد. هەر کاتێک بتەوێت دەتوانیت دەستکارییان بکەیت یان بیانسڕیتەوە.',
    paywallTitle: 'چۆن دەست پێ دەکەیت؟',
    paywallSubtitle: 'ئەمڕۆ بەخۆڕایی دەست پێ بکە. پریمیۆم بەم زووانە دێت.',
    paywallComingSoon: 'بەم زووانە',
    paywallCurrent: 'پلانەکەت',
    paywallContinueFree: 'بەخۆڕایی بەردەوام بە',
  },
  en: {
    appTitle: 'Hawrê — Your Companion',
    languageName: 'English',
    switchLanguage: 'کوردی',
    aiDisclosureBadge: 'AI Companion • Adults 18+',
    authTitle: 'Welcome to Hawrê',
    authSubtitle: 'A little mountain spirit who listens in Sorani and keeps you company every day.',
    displayNameLabel: 'What should we call you?',
    displayNamePlaceholder: 'Enter your name (e.g., Soran)',
    ageConfirmLabel: 'I confirm that I am 18 years of age or older.',
    aiConsentLabel: 'I understand this is an AI character and I control what is remembered.',
    continueButton: 'Continue',
    meetTitle: 'Meet Hawrê, your companion',
    meetSubtitle: 'Hawrê brings you back to center and helps you with everyday life.',
    meetButton: 'Meet Hawrê',
    worldGreetingLabel: 'In the valley',
    worldStartChat: 'Open Conversation',
    worldOpenNotebook: 'Memory Notebook',
    worldDailyActivity: "Today's Activity",
    chatPlaceholder: 'Write in Sorani or English...',
    chatSend: 'Send',
    chatSuggestedTitle: 'Suggested Topics',
    chatReportButton: 'Report',
    chatReportedToast: 'Thank you. Your report was logged.',
    voicePlaceholder: 'Speak to write...',
    voiceListening: 'Listening...',
    voiceTranscript: 'Voice transcript (editable before sending)',
    notebookTitle: 'Memory Notebook',
    notebookSubtitle: 'Everything remembered about you is visible here. Edit or delete anytime.',
    notebookPauseLabel: 'Pause new memories',
    notebookAddPlaceholder: 'Add a memory',
    notebookAddButton: 'Add',
    notebookEmpty: 'No memories saved yet.',
    notebookDelete: 'Delete',
    notifTitle: 'Can Hawrê text you first?',
    notifSubtitle: 'Get gentle check-ins so Hawrê comes to you.',
    notifAllow: 'Allow Check-ins',
    notifSkip: 'Not now',
    back: 'Back',
    readingTitle: 'Getting to know you',
    typing: 'Hawrê is typing...',
    readingProgress: '{n} of {total}',
    readingError: "Couldn't save your answers. Check your connection and try again.",
    retry: 'Try again',
    matchEyebrow: 'Your reading',
    matchTitle: '{character} is your match',
    matchMemoriesNote: "I've saved a few things to your Memory Notebook. You can edit or delete them anytime.",
    paywallTitle: 'Choose how to start',
    paywallSubtitle: 'Start free today. Premium is coming soon.',
    paywallComingSoon: 'Coming soon',
    paywallCurrent: 'Your plan',
    paywallContinueFree: 'Continue for free',
  },
};
