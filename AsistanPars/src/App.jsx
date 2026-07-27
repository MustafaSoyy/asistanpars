import {
  AlarmClock,
  Bell,
  Bot,
  CalendarDays,
  ChevronLeft,
  CircleDollarSign,
  CloudSun,
  Compass,
  FileText,
  LayoutDashboard,
  Map,
  Menu,
  MoonStar,
  Newspaper,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  defaultLocation,
  getNextAlarmTime,
  useClock,
  useLocalStorage,
} from "./lib";
import { defaultPrayerLocation } from "./diyanetLocations";
import HomePage from "./pages/HomePage";
import GeminiPage from "./pages/GeminiPage";
import { MapPage, NewsPage, WeatherPage } from "./pages/ExplorePages";
import {
  CalendarPage,
  NotesPage,
  RemindersPage,
} from "./pages/ProductivityPages";
import MarketsPage from "./pages/MarketsPage";
import {
  AlarmsPage,
  CountdownPage,
  PrayerPage,
  StopwatchPage,
  WorldClockPage,
} from "./pages/TimePages";

const groups = [
  {
    label: "Genel",
    items: [
      { id: "home", label: "Ana Ekran", icon: LayoutDashboard },
      { id: "gemini", label: "Yapay Zekâ", icon: Bot, accent: true },
    ],
  },
  {
    label: "Keşfet",
    items: [
      { id: "map", label: "Harita", icon: Map },
      { id: "news", label: "Haberler", icon: Newspaper },
      { id: "weather", label: "Hava Durumu", icon: CloudSun },
      { id: "markets", label: "Yatırım ve Döviz", icon: CircleDollarSign },
    ],
  },
  {
    label: "Planla",
    items: [
      { id: "notes", label: "Notlar", icon: NotebookPen },
      { id: "reminders", label: "Anımsatıcılar", icon: Bell },
      { id: "calendar", label: "Takvim", icon: CalendarDays },
    ],
  },
  {
    label: "Zaman",
    items: [
      { id: "prayer", label: "Namaz Vakitleri", icon: MoonStar },
      { id: "world", label: "Dünya Saati", icon: Compass },
      { id: "alarms", label: "Alarm", icon: AlarmClock },
      { id: "stopwatch", label: "Kronometre", icon: Timer },
      { id: "countdown", label: "Geri Sayım", icon: Timer },
    ],
  },
];

const pageNames = Object.fromEntries(
  groups.flatMap((group) => group.items.map((item) => [item.id, item.label])),
);

function App() {
  const [activePage, setActivePage] = useState("home");
  const [sidebarOpen, setSidebarOpen] = useLocalStorage(
    "asistanpars.sidebar-open",
    true,
  );
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useLocalStorage("asistanpars.theme", "dark");
  const [mapLocation, setMapLocation] = useLocalStorage(
    "asistanpars.map-location",
    defaultLocation,
  );
  const [weatherLocation, setWeatherLocation] = useLocalStorage(
    "asistanpars.weather-location",
    defaultLocation,
  );
  const [prayerLocation, setPrayerLocation] = useLocalStorage(
    "asistanpars.prayer-location",
    defaultPrayerLocation,
  );
  const [notes, setNotes] = useLocalStorage("asistanpars.notes", []);
  const [reminders, setReminders] = useLocalStorage(
    "asistanpars.reminders",
    [],
  );
  const [alarms, setAlarms] = useLocalStorage("asistanpars.alarms", []);
  const now = useClock();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileMenu(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    const unsubscribe = window.asistan?.onNavigate?.((page) => {
      setActivePage(page);
      setMobileMenu(false);
    });
    return unsubscribe;
  }, []);

  const scheduleItems = useMemo(() => {
    const reminderItems = reminders.map((item) => ({
      id: item.id,
      type: "reminder",
      title: item.title,
      body: item.note || "Anımsatıcının zamanı geldi.",
      when: new Date(`${item.date}T${item.time || "09:00"}:00`).getTime(),
      enabled: item.enabled,
      repeat: "once",
    }));
    const alarmItems = alarms.map((item) => ({
      id: item.id,
      type: "alarm",
      title: item.label || "Alarm",
      body: `Saat ${item.time}`,
      when: getNextAlarmTime(item.time),
      enabled: item.enabled,
      repeat: "daily",
    }));
    return [...reminderItems, ...alarmItems];
  }, [alarms, reminders]);

  useEffect(() => {
    window.asistan?.syncSchedule?.(scheduleItems);
  }, [scheduleItems]);

  const navigate = (page) => {
    setActivePage(page);
    setMobileMenu(false);
    setSearchOpen(false);
    setQuery("");
  };

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const normalized = query.toLocaleLowerCase("tr-TR");
    return groups
      .flatMap((group) => group.items)
      .filter((item) =>
        item.label.toLocaleLowerCase("tr-TR").includes(normalized),
      );
  }, [query]);

  const pageProps = {
    mapLocation,
    setMapLocation,
    weatherLocation,
    setWeatherLocation,
    prayerLocation,
    setPrayerLocation,
    notes,
    setNotes,
    reminders,
    setReminders,
    alarms,
    setAlarms,
    navigate,
  };

  return (
    <div className={`app-shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
      <aside className={`sidebar ${mobileMenu ? "mobile-visible" : ""}`}>
        <div className="brand">
          <div className="brand-mark">A</div>
          <div className="brand-copy">
            <strong>AsistanPars</strong>
            <span>Yaşam Merkezi</span>
          </div>
          <button
            className="icon-button sidebar-collapse"
            onClick={() => setSidebarOpen((value) => !value)}
            aria-label={sidebarOpen ? "Menüyü daralt" : "Menüyü genişlet"}
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? "Menüyü daralt" : "Menüyü genişlet"}
          >
            {sidebarOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
          </button>
          <button
            className="icon-button mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>
        </div>

        <nav className="nav">
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-group-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${
                      activePage === item.id ? "active" : ""
                    } ${item.accent ? "ai-item" : ""}`}
                    onClick={() => navigate(item.id)}
                    title={!sidebarOpen ? item.label : undefined}
                  >
                    <Icon />
                    <span>{item.label}</span>
                    {item.accent && <Sparkles className="nav-sparkle" />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="nav-item"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Settings />
            <span>{theme === "dark" ? "Açık Tema" : "Koyu Tema"}</span>
          </button>
          <div className="version">AsistanPars v1.0.0</div>
        </div>
      </aside>

      {mobileMenu && (
        <button
          aria-label="Menüyü kapat"
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <section
        className={`workspace ${
          activePage === "gemini" ||
          activePage === "map" ||
          activePage === "markets"
            ? "fullscreen-workspace"
            : ""
        }`}
      >
        {(activePage === "gemini" ||
          activePage === "map" ||
          activePage === "markets") && (
          <button
            className="icon-button mobile-menu fullscreen-mobile-menu"
            onClick={() => setMobileMenu(true)}
            aria-label="Menüyü aç"
          >
            <Menu />
          </button>
        )}
        {activePage !== "gemini" &&
          activePage !== "map" &&
          activePage !== "markets" && (
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="icon-button mobile-menu"
                onClick={() => setMobileMenu(true)}
              >
                <Menu />
              </button>
              <div>
                <span className="eyebrow">AsistanPars</span>
                <h1>{pageNames[activePage]}</h1>
              </div>
            </div>

            <div className="topbar-actions">
              <div className="topbar-clock">
                <strong>
                  {now.toLocaleTimeString("tr-TR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </strong>
                <span>
                  {now.toLocaleDateString("tr-TR", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
              <button
                className="search-button"
                onClick={() => setSearchOpen(true)}
              >
                <Search />
                <span>Ara</span>
                <kbd>Ctrl K</kbd>
              </button>
            </div>
          </header>
        )}

        <main
          className={`page ${
            activePage === "gemini"
              ? "gemini-page"
              : activePage === "map"
                ? "map-page"
                : activePage === "markets"
                  ? "markets-web-page"
                : ""
          }`}
        >
          {activePage === "home" && <HomePage {...pageProps} />}
          {activePage === "gemini" && <GeminiPage />}
          {activePage === "map" && <MapPage {...pageProps} />}
          {activePage === "news" && <NewsPage />}
          {activePage === "weather" && <WeatherPage {...pageProps} />}
          {activePage === "markets" && <MarketsPage />}
          {activePage === "notes" && <NotesPage {...pageProps} />}
          {activePage === "reminders" && <RemindersPage {...pageProps} />}
          {activePage === "calendar" && <CalendarPage {...pageProps} />}
          {activePage === "prayer" && <PrayerPage {...pageProps} />}
          {activePage === "world" && <WorldClockPage />}
          {activePage === "alarms" && <AlarmsPage {...pageProps} />}
          {activePage === "stopwatch" && <StopwatchPage />}
          {activePage === "countdown" && <CountdownPage />}
        </main>
      </section>

      {searchOpen && (
        <div className="command-backdrop" onMouseDown={() => setSearchOpen(false)}>
          <div className="command" onMouseDown={(event) => event.stopPropagation()}>
            <div className="command-input">
              <Search />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Uygulamada ara…"
              />
              <button className="icon-button" onClick={() => setSearchOpen(false)}>
                <X />
              </button>
            </div>
            <div className="command-results">
              {(query ? searchResults : groups[0].items).map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.id} onClick={() => navigate(item.id)}>
                    <Icon />
                    <span>{item.label}</span>
                    <ChevronLeft className="result-arrow" />
                  </button>
                );
              })}
              {query && searchResults.length === 0 && (
                <div className="empty-inline">
                  <FileText />
                  <span>Sonuç bulunamadı</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
