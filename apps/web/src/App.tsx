import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { api } from './services/api';
import { useArenaStore } from './stores/useArenaStore';
import { BKArenaCanvas } from './three/BKArenaCanvas';
import { Preloader } from './components/Preloader';
import { TopNav } from './components/TopNav';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CustomCursor, ToastContainer } from './components/Overlays';
import { BasketDrawer } from './components/BasketDrawer';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { SeatSelectionPage } from './pages/SeatSelectionPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { MyTicketsPage } from './pages/MyTicketsPage';
import { AboutPage, ContactPage, ExperiencesPage } from './pages/InfoPages';
import { AdminPage } from './pages/AdminPage';

function AppBootstrap() {
  const { setEvents, setSponsors, setSiteContent, setActiveEvent } = useArenaStore();

  // Force immediate reload when a new service worker is installed
  // This ensures mobile browsers always get the latest version
  useRegisterSW({
    onNeedRefresh() {
      // New content available — reload immediately (skipWaiting handles activation)
      window.location.reload();
    },
    onOfflineReady() {},
  });

  useEffect(() => {
    api
      .getVenueSummary()
      .then((res) => {
        if (res?.content) setSiteContent(res.content);
      })
      .catch(() => {});

    api
      .getSponsors()
      .then(setSponsors)
      .catch(() => {});

    api
      .getEvents()
      .then((evs) => {
        setEvents(evs);
        // Set first event as active but don't preload seat map
        // (seat maps are loaded on-demand in SeatSelectionPage)
        if (evs && evs.length > 0 && evs[0]) {
          setActiveEvent(evs[0]);
        }
      })
      .catch((err) => {
        console.error('Failed to load events:', err);
      });
  }, [setEvents, setSponsors, setSiteContent, setActiveEvent]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <AppBootstrap />
      <Preloader />
      <BKArenaCanvas />
      <TopNav />
      <CustomCursor />
      <ToastContainer />
      <BasketDrawer />

      <main className="relative min-h-screen pointer-events-none">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:slug" element={<EventDetailPage />} />
          <Route path="/events/:slug/seats" element={<SeatSelectionPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/my-tickets" element={<MyTicketsPage />} />
          <Route path="/experiences" element={<ExperiencesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>

      <MobileBottomNav />
    </BrowserRouter>
  );
}

export default App;
