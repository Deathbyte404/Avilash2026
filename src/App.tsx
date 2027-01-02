import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AvilashWatermark } from './components/HeritageOrnament';
import { ParchmentBottomCorners } from './components/CulturalAtmosphere';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ActivitiesPage, DepartmentsPage } from './pages/ActivitiesDepartmentsPages';
import { EventsPage, GalleryPage } from './pages/EventsGalleryPages';
import { ArticlesPage } from './pages/ArticlesPage';
import { AchievementsPage, ContactPage, NoticesPage, TeamPage } from './pages/CommunityPages';
import { OfficialThingsPage } from './pages/OfficialThingsPage';
import { VideosPage } from './pages/VideosPage';
import { RulebookPage } from './pages/RulebookPage';
import { JoinPage } from './pages/JoinPage';
import { AdminPage } from './pages/AdminPage';
import { NotFoundPage } from './pages/NotFoundPage';

const SimulatorPage = React.lazy(() =>
  import('./pages/SimulatorPage').then((mod) => ({ default: mod.SimulatorPage }))
);

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F3E9] flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-[#FCF9F2] rulebook-outer-frame p-8 rounded-sm">
            <h1 className="text-2xl font-serif-display font-semibold text-[#641E32] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5A4A42] mb-5">
              Please refresh the page to continue exploring Avilash.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { route, lang } = useApp();

  const renderPage = () => {
    switch (route) {
      case '/':
        return <HomePage />;
      case '/about':
        return <AboutPage />;
      case '/activities':
        return <ActivitiesPage />;
      case '/departments':
        return <DepartmentsPage />;
      case '/simulator':
        return (
          <React.Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center px-6 py-20 text-center">
                <p className="font-serif-display text-lg text-[#641E32]">
                  {lang === 'bn' ? 'অভিলাষ সিমুলেটর প্রস্তুত হচ্ছে...' : 'Loading AVILASH Simulator...'}
                </p>
              </div>
            }
          >
            <SimulatorPage />
          </React.Suspense>
        );
      case '/events':
        return <EventsPage />;
      case '/articles':
        return <ArticlesPage />;
      case '/gallery':
        return <GalleryPage />;
      case '/official-things':
        return <OfficialThingsPage />;
      case '/videos':
        return <VideosPage />;
      case '/team':
        return <TeamPage />;
      case '/achievements':
        return <AchievementsPage />;
      case '/notices':
        return <NoticesPage />;
      case '/rulebook':
        return <RulebookPage />;
      case '/join':
        return <JoinPage />;
      case '/contact':
        return <ContactPage />;
      case '/admin':
        return <AdminPage />;
      default:
        return <NotFoundPage />;
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col parchment-canvas text-[#202020] relative ${
        lang === 'bn' ? 'lang-bn' : ''
      }`}
    >
      {/* Centered Official Avilash Logo Watermark (unchanged, non-blocking) */}
      <AvilashWatermark />

      <Navbar />
      <SearchModal />
      <main className="flex-1 relative z-10 overflow-x-clip">
        <div className="relative z-10">{renderPage()}</div>
        {/* Bottom-left palette/brushes & bottom-right classical dancer/masks resting cleanly above footer */}
        <ParchmentBottomCorners route={route} />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
