import { useEffect, useState } from 'react';
import { LANGUAGES } from './data/languages';
import { allVocabFor } from './data/seed';
import { actions, useApp } from './store/appStore';
import type { ReadingText, View } from './types';
import { MobileNav } from './components/MobileNav';
import { Reader, type ReaderWordInput } from './components/Reader';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { UpgradeProvider } from './components/UpgradeGate';
import { WelcomeModal } from './components/WelcomeModal';
import { Modal, Toast } from './components/ui';
import { Dashboard } from './views/Dashboard';
import { LibraryView } from './views/LibraryView';
import { PlanView } from './views/PlanView';
import { PracticeView } from './views/PracticeView';
import { ProgressView } from './views/ProgressView';
import { SessionRunner } from './views/session/SessionRunner';
import { WordsView } from './views/WordsView';

export default function App() {
  const state = useApp();
  const [view, setView] = useState<View>('today');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [readerText, setReaderText] = useState<ReadingText | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view]);

  function openText(text: ReadingText): void {
    setReaderText(text);
  }

  function addWord(word: ReaderWordInput): void {
    actions.addCustomWord(word);
    setToast(`“${word.term}” kelime listene eklendi.`);
  }

  const readerLanguage = readerText ? LANGUAGES[readerText.language] : LANGUAGES[state.settings.language];
  const readerVocab = readerText
    ? allVocabFor(readerText.language, state.customWords)
    : [];

  return (
    <UpgradeProvider onNavigate={setView}>
      <div className="min-h-screen">
        <Sidebar view={view} onNavigate={setView} onSettings={() => setSettingsOpen(true)} />

        <div className="lg:pl-[280px]">
          <div className="mx-auto min-h-screen max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
            <Topbar view={view} onSettings={() => setSettingsOpen(true)} onNavigate={setView} />

            <main key={view} className="animate-fade-up">
              {view === 'today' && (
                <Dashboard
                  onStart={() => actions.startSession()}
                  onOpenText={openText}
                  onNavigate={setView}
                />
              )}
              {view === 'words' && <WordsView onStart={() => actions.startSession()} />}
              {view === 'library' && <LibraryView onOpenText={openText} />}
              {view === 'practice' && <PracticeView />}
              {view === 'progress' && <ProgressView />}
              {view === 'plans' && <PlanView />}
            </main>
          </div>
        </div>

        <MobileNav view={view} onNavigate={setView} />

        {state.session && <SessionRunner />}

        {readerText && (
          <Modal
            title="Metin okuma"
            subtitle={`${readerLanguage.name} · ${readerText.titleTr}`}
            onClose={() => setReaderText(null)}
            size="lg"
          >
            <Reader
              text={readerText}
              language={readerLanguage}
              vocab={readerVocab}
              ttsRate={state.settings.ttsRate}
              onAddWord={addWord}
            />
          </Modal>
        )}

        {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
        {!state.onboarded && <WelcomeModal onClose={() => actions.markOnboarded()} />}
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      </div>
    </UpgradeProvider>
  );
}
