import {
  ArrowRight,
  Bell,
  Bot,
  CalendarDays,
  CircleDollarSign,
  CloudSun,
  MoonStar,
  NotebookPen,
  Plus,
  Sparkles,
} from "lucide-react";
import { request, useAsync, weatherCodes } from "../lib";

function HomePage({
  weatherLocation,
  prayerLocation,
  reminders,
  notes,
  navigate,
}) {
  const weather = useAsync(
    () =>
      request(
        `https://api.open-meteo.com/v1/forecast?latitude=${weatherLocation.latitude}&longitude=${weatherLocation.longitude}&current=temperature_2m,apparent_temperature,weather_code&timezone=auto`,
      ),
    [weatherLocation.latitude, weatherLocation.longitude],
  );

  const upcoming = reminders
    .filter(
      (item) =>
        item.enabled &&
        new Date(`${item.date}T${item.time || "09:00"}`).getTime() > Date.now(),
    )
    .sort(
      (a, b) =>
        new Date(`${a.date}T${a.time}`).getTime() -
        new Date(`${b.date}T${b.time}`).getTime(),
    )
    .slice(0, 3);

  const current = weather.data?.current;
  const weatherInfo = weatherCodes[current?.weather_code] || ["—", "☀️"];

  return (
    <div className="home-stack">
      <section className="hero-card">
        <div className="hero-glow" />
        <div className="hero-content">
          <span className="hero-kicker">
            <Sparkles />
            Günaydın, bugün ne yapalım?
          </span>
          <h2>Günün tamamı tek bir yerde.</h2>
          <p>
            Planlarını düzenle, gündemi takip et ve Gemini ile aklına gelen her
            şeyi sor.
          </p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => navigate("gemini")}>
              <Bot />
              Gemini’ye Sor
            </button>
            <button className="secondary-button" onClick={() => navigate("notes")}>
              <Plus />
              Yeni Not
            </button>
          </div>
        </div>
        <div className="hero-orb">
          <div className="orb-ring" />
          <div className="orb-core">A</div>
        </div>
      </section>

      <section className="summary-grid">
        <button className="summary-card weather-card" onClick={() => navigate("weather")}>
          <div className="summary-icon">
            <CloudSun />
          </div>
          <div>
            <span>{weatherLocation.name}</span>
            <strong>
              {current ? `${Math.round(current.temperature_2m)}°` : "—"}
            </strong>
            <small>{weatherInfo[0]}</small>
          </div>
          <span className="weather-emoji">{weatherInfo[1]}</span>
        </button>

        <button className="summary-card" onClick={() => navigate("markets")}>
          <div className="summary-icon green">
            <CircleDollarSign />
          </div>
          <div className="rate-list">
            <span>Piyasalar</span>
            <strong>Google Finans</strong>
            <small>Döviz, hisseler, endeksler ve kripto</small>
          </div>
        </button>

        <button className="summary-card" onClick={() => navigate("prayer")}>
          <div className="summary-icon purple">
            <MoonStar />
          </div>
          <div>
            <span>Namaz Vakitleri</span>
            <strong>Bugünün vakitleri</strong>
            <small>{prayerLocation.name} için görüntüle</small>
          </div>
          <ArrowRight className="card-arrow" />
        </button>

        <button className="summary-card" onClick={() => navigate("calendar")}>
          <div className="summary-icon orange">
            <CalendarDays />
          </div>
          <div>
            <span>Takvim</span>
            <strong>
              {new Date().toLocaleDateString("tr-TR", {
                day: "numeric",
                month: "long",
              })}
            </strong>
            <small>
              {new Date().toLocaleDateString("tr-TR", { weekday: "long" })}
            </small>
          </div>
        </button>
      </section>

      <section className="home-columns">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Plan</span>
              <h3>Yaklaşan anımsatıcılar</h3>
            </div>
            <button className="text-button" onClick={() => navigate("reminders")}>
              Tümünü gör <ArrowRight />
            </button>
          </div>
          <div className="agenda-list">
            {upcoming.length > 0 ? (
              upcoming.map((item) => (
                <div className="agenda-item" key={item.id}>
                  <div className="agenda-dot" />
                  <div>
                    <strong>{item.title}</strong>
                    <span>
                      {new Date(`${item.date}T${item.time}`).toLocaleString(
                        "tr-TR",
                        {
                          day: "numeric",
                          month: "long",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </span>
                  </div>
                  <Bell />
                </div>
              ))
            ) : (
              <div className="empty-state compact">
                <Bell />
                <strong>Yaklaşan anımsatıcı yok</strong>
                <span>Gününü planlamak için yeni bir anımsatıcı ekle.</span>
              </div>
            )}
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Notlar</span>
              <h3>Son notların</h3>
            </div>
            <button className="text-button" onClick={() => navigate("notes")}>
              Aç <ArrowRight />
            </button>
          </div>
          <div className="mini-notes">
            {notes.slice(0, 3).map((note) => (
              <button key={note.id} onClick={() => navigate("notes")}>
                <NotebookPen />
                <div>
                  <strong>{note.title || "Başlıksız not"}</strong>
                  <span>{note.content || "Boş not"}</span>
                </div>
              </button>
            ))}
            {notes.length === 0 && (
              <div className="empty-state compact">
                <NotebookPen />
                <strong>Henüz not yok</strong>
                <span>Fikirlerini kaybetmeden burada sakla.</span>
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}

export default HomePage;
