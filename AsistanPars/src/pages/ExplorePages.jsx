import {
  ArrowRight,
  CloudRain,
  Droplets,
  ExternalLink,
  MapPin,
  Newspaper,
  Search,
  Sunrise,
  Sunset,
  ThermometerSun,
  Wind,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  formatDate,
  openExternal,
  request,
  useAsync,
  weatherCodes,
} from "../lib";

export function MapPage({ mapLocation }) {
  const mapUrl = `https://www.google.com/maps/@${mapLocation.latitude},${mapLocation.longitude},14z/data=!5m1!1e1?entry=ttu`;

  return (
    <div className="map-fullscreen">
      <webview
        key={mapUrl}
        className="map-webview"
        title="AsistanPars Google Maps"
        src={mapUrl}
        partition="persist:maps"
        allowpopups="true"
        useragent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      />
    </div>
  );
}

const newsCategories = [
  ["Gündem", "Türkiye"],
  ["Dünya", "Dünya"],
  ["Ekonomi", "Ekonomi"],
  ["Teknoloji", "Teknoloji"],
  ["Bilim", "Bilim"],
  ["Spor", "Spor"],
  ["Kültür", "Kültür Sanat"],
];

function parseNews(xml) {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  return [...document.querySelectorAll("item")].slice(0, 24).map((item) => ({
    title: item.querySelector("title")?.textContent || "Başlıksız haber",
    link: item.querySelector("link")?.textContent || "",
    published: item.querySelector("pubDate")?.textContent || "",
    source: item.querySelector("source")?.textContent || "Google Haberler",
  }));
}

export function NewsPage() {
  const [category, setCategory] = useState(newsCategories[0]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
      category[1],
    )}&hl=tr&gl=TR&ceid=TR:tr`;
    request(url, { text: true })
      .then((xml) => {
        if (active) setNews(parseNews(xml));
      })
      .catch(() => {
        if (active) setError("Haberler şu anda alınamadı.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category]);

  return (
    <div className="content-stack">
      <div className="category-row">
        {newsCategories.map((item) => (
          <button
            key={item[0]}
            className={category[0] === item[0] ? "active" : ""}
            onClick={() => setCategory(item)}
          >
            {item[0]}
          </button>
        ))}
      </div>

      <div className="section-title-row">
        <div>
          <span className="section-kicker">Canlı gündem</span>
          <h2>{category[0]} haberleri</h2>
        </div>
        <Newspaper />
      </div>

      {loading && <div className="loading-panel">Haberler hazırlanıyor…</div>}
      {error && <div className="error-banner">{error}</div>}

      <div className="news-grid">
        {!loading &&
          news.map((item, index) => (
            <button
              className={`news-card ${index === 0 ? "featured" : ""}`}
              key={`${item.link}-${index}`}
              onClick={() => openExternal(item.link)}
            >
              <div className="news-visual">
                <span>{item.source.slice(0, 2).toLocaleUpperCase("tr-TR")}</span>
                <Newspaper />
              </div>
              <div className="news-copy">
                <span>{item.source}</span>
                <h3>{item.title.replace(` - ${item.source}`, "")}</h3>
                <small>
                  {item.published
                    ? new Date(item.published).toLocaleString("tr-TR", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Şimdi"}
                </small>
              </div>
              <ExternalLink className="news-link" />
            </button>
          ))}
      </div>
    </div>
  );
}

export function WeatherPage({ weatherLocation, setWeatherLocation }) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [searching, setSearching] = useState(false);

  const forecast = useAsync(
    () =>
      request(
        `https://api.open-meteo.com/v1/forecast?latitude=${weatherLocation.latitude}&longitude=${weatherLocation.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=7`,
      ),
    [weatherLocation.latitude, weatherLocation.longitude],
  );

  const searchCity = async (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const data = await request(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          query,
        )}&count=6&language=tr&format=json`,
      );
      setPlaces(data.results || []);
    } finally {
      setSearching(false);
    }
  };

  const choose = (place) => {
    setWeatherLocation({
      name: place.name,
      country: place.country || "",
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: place.timezone,
    });
    setPlaces([]);
    setQuery("");
  };

  const current = forecast.data?.current;
  const daily = forecast.data?.daily;
  const hourly = forecast.data?.hourly;
  const info = weatherCodes[current?.weather_code] || ["—", "☀️"];
  const hourStart = useMemo(() => {
    if (!hourly?.time) return 0;
    const index = hourly.time.findIndex((time) => new Date(time) >= new Date());
    return Math.max(0, index);
  }, [hourly]);

  return (
    <div className="content-stack">
      <section className="location-selector-row">
        <div>
          <span className="section-kicker">Hava durumu konumu</span>
          <strong>
            {weatherLocation.name}, {weatherLocation.country}
          </strong>
        </div>
        <div className="weather-search-wrap">
          <form className="field-search large" onSubmit={searchCity}>
            <Search />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="İl veya ilçe ara"
            />
            <button>{searching ? "Aranıyor…" : "Konum Seç"}</button>
          </form>
          {places.length > 0 && (
            <div className="place-popover">
              {places.map((place) => (
                <button key={place.id} onClick={() => choose(place)}>
                  <MapPin />
                  <span>
                    <strong>{place.name}</strong>
                    {place.admin1 ? `, ${place.admin1}` : ""} · {place.country}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {forecast.loading && <div className="loading-panel">Tahmin hazırlanıyor…</div>}
      {forecast.error && (
        <div className="error-banner">Hava durumu bilgisi alınamadı.</div>
      )}

      {forecast.data && (
        <>
          <section className="weather-hero">
            <div>
              <span className="hero-kicker">
                <MapPin /> {weatherLocation.name}, {weatherLocation.country}
              </span>
              <div className="big-temperature">
                {Math.round(current.temperature_2m)}°
              </div>
              <h2>
                {info[1]} {info[0]}
              </h2>
              <p>Hissedilen {Math.round(current.apparent_temperature)}°</p>
            </div>
            <div className="weather-metrics">
              <div>
                <Droplets />
                <span>Nem</span>
                <strong>%{current.relative_humidity_2m}</strong>
              </div>
              <div>
                <Wind />
                <span>Rüzgâr</span>
                <strong>{Math.round(current.wind_speed_10m)} km/sa</strong>
              </div>
              <div>
                <CloudRain />
                <span>Yağış</span>
                <strong>%{daily.precipitation_probability_max[0]}</strong>
              </div>
              <div>
                <ThermometerSun />
                <span>En yüksek</span>
                <strong>{Math.round(daily.temperature_2m_max[0])}°</strong>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h3>Saatlik tahmin</h3>
              <span>Önümüzdeki 12 saat</span>
            </div>
            <div className="hourly-strip">
              {hourly.time.slice(hourStart, hourStart + 12).map((time, offset) => {
                const index = hourStart + offset;
                const hourInfo =
                  weatherCodes[hourly.weather_code[index]] || ["—", "☀️"];
                return (
                  <div key={time}>
                    <span>
                      {offset === 0
                        ? "Şimdi"
                        : new Date(time).toLocaleTimeString("tr-TR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                    </span>
                    <b>{hourInfo[1]}</b>
                    <strong>{Math.round(hourly.temperature_2m[index])}°</strong>
                    <small>%{hourly.precipitation_probability[index]}</small>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="forecast-grid">
            {daily.time.map((date, index) => {
              const dayInfo = weatherCodes[daily.weather_code[index]] || ["—", "☀️"];
              return (
                <article className="forecast-card" key={date}>
                  <span>
                    {index === 0
                      ? "Bugün"
                      : formatDate(new Date(`${date}T12:00:00`), {
                          weekday: "long",
                        })}
                  </span>
                  <b>{dayInfo[1]}</b>
                  <strong>
                    {Math.round(daily.temperature_2m_max[index])}°
                    <small>{Math.round(daily.temperature_2m_min[index])}°</small>
                  </strong>
                  <em>{dayInfo[0]}</em>
                </article>
              );
            })}
          </section>

          <section className="sun-panel panel">
            <div>
              <Sunrise />
              <span>Gün doğumu</span>
              <strong>
                {new Date(daily.sunrise[0]).toLocaleTimeString("tr-TR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </strong>
            </div>
            <div className="sun-line"><span /></div>
            <div>
              <Sunset />
              <span>Gün batımı</span>
              <strong>
                {new Date(daily.sunset[0]).toLocaleTimeString("tr-TR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </strong>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
