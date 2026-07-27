import {
  AlarmClock,
  BellRing,
  Check,
  ChevronRight,
  CirclePause,
  CirclePlay,
  Clock3,
  Flag,
  Globe2,
  MapPin,
  MoonStar,
  Plus,
  RotateCcw,
  Sunrise,
  Timer,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { defaultPrayerLocation, diyanetCities } from "../diyanetLocations";
import {
  openExternal,
  request,
  uid,
  useAsync,
  useClock,
  useLocalStorage,
} from "../lib";

const prayerNames = {
  imsak: "İmsak",
  gunes: "Güneş",
  ogle: "Öğle",
  ikindi: "İkindi",
  aksam: "Akşam",
  yatsi: "Yatsı",
};

const DIYANET_ORIGIN = "https://namazvakitleri.diyanet.gov.tr";

function normalizeDiyanetName(value) {
  const cleaned = value
    .replace(/\s+Namaz\s+Vakitleri.*$/iu, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned
    .toLocaleLowerCase("tr-TR")
    .replace(/(^|\s)\S/g, (letter) => letter.toLocaleUpperCase("tr-TR"));
}

function parseDiyanetLocations(html, province) {
  const document = new DOMParser().parseFromString(html, "text/html");
  const locations = [
    {
      ...province,
      province: province.name,
      country: "Türkiye",
    },
  ];
  const seen = new Set([province.path.toLocaleLowerCase("tr-TR")]);

  document.querySelectorAll('a[href*="/tr-TR/"]').forEach((anchor) => {
    let url;
    try {
      url = new URL(anchor.getAttribute("href"), DIYANET_ORIGIN);
    } catch {
      return;
    }
    const match = url.pathname.match(
      /^\/tr-TR\/(\d+)\/([^/?#]*(?:namaz-vakti|namaz-vakitleri))$/i,
    );
    if (!match || seen.has(url.pathname.toLocaleLowerCase("tr-TR"))) return;
    const name = normalizeDiyanetName(anchor.textContent);
    if (!name) return;
    seen.add(url.pathname.toLocaleLowerCase("tr-TR"));
    locations.push({
      name,
      province: province.name,
      country: "Türkiye",
      diyanetId: Number(match[1]),
      path: url.pathname,
    });
  });

  return locations.sort((first, second) => {
    if (first.path === province.path) return -1;
    if (second.path === province.path) return 1;
    return first.name.localeCompare(second.name, "tr-TR");
  });
}

function parseDiyanetPrayerPage(html) {
  const document = new DOMParser().parseFromString(html, "text/html");
  const row = document.querySelector("#tab-1 tbody tr");
  if (!row) throw new Error("Diyanet vakit tablosu bulunamadı.");

  const cells = [...row.querySelectorAll("td")].map((cell) =>
    cell.textContent.replace(/\s+/g, " ").trim(),
  );
  const times = cells.filter((value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value));
  if (times.length < 6) throw new Error("Diyanet vakitleri okunamadı.");

  return {
    dateLabel: cells[0] || "",
    hijriDate: cells[1] || "",
    timings: Object.fromEntries(
      Object.keys(prayerNames).map((key, index) => [key, times[index]]),
    ),
  };
}

export function PrayerPage({ prayerLocation, setPrayerLocation }) {
  const now = useClock(1000);
  const activeLocation = prayerLocation?.diyanetId
    ? prayerLocation
    : defaultPrayerLocation;
  const province =
    diyanetCities.find((city) => city.name === activeLocation.province) ||
    diyanetCities.find((city) => city.name === activeLocation.name) ||
    defaultPrayerLocation;
  const [districts, setDistricts] = useState([]);
  const [districtsLoading, setDistrictsLoading] = useState(true);
  const [districtsError, setDistrictsError] = useState(false);
  const dateKey = now.toLocaleDateString("tr-TR", {
    timeZone: "Europe/Istanbul",
  });
  const pageUrl = `${DIYANET_ORIGIN}${activeLocation.path}`;

  useEffect(() => {
    if (!prayerLocation?.diyanetId) {
      setPrayerLocation(defaultPrayerLocation);
    }
  }, [prayerLocation?.diyanetId, setPrayerLocation]);

  useEffect(() => {
    let active = true;
    setDistrictsLoading(true);
    setDistrictsError(false);
    request(`${DIYANET_ORIGIN}${province.path}`, { text: true })
      .then((html) => {
        if (active) setDistricts(parseDiyanetLocations(html, province));
      })
      .catch(() => {
        if (active) {
          setDistricts([
            { ...province, province: province.name, country: "Türkiye" },
          ]);
          setDistrictsError(true);
        }
      })
      .finally(() => {
        if (active) setDistrictsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [province.path]);

  const prayer = useAsync(
    async () =>
      parseDiyanetPrayerPage(await request(pageUrl, { text: true })),
    [dateKey, pageUrl],
  );

  const timings = prayer.data?.timings;
  const entries = timings
    ? Object.entries(prayerNames).map(([key, name]) => ({
        key,
        name,
        time: timings[key],
      }))
    : [];

  const nextPrayer = useMemo(() => {
    if (!entries.length) return null;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    return (
      entries.find((item) => {
        const [hour, minute] = item.time.split(":").map(Number);
        return hour * 60 + minute > currentMinutes;
      }) || entries[0]
    );
  }, [entries, now]);

  const remaining = useMemo(() => {
    if (!nextPrayer) return "";
    const [hour, minute] = nextPrayer.time.split(":").map(Number);
    let target = new Date(now);
    target.setHours(hour, minute, 0, 0);
    if (target <= now) target = new Date(target.getTime() + 86_400_000);
    const diff = Math.max(0, target - now);
    const hours = Math.floor(diff / 3_600_000);
    const minutes = Math.floor((diff % 3_600_000) / 60_000);
    return `${hours} sa ${minutes} dk`;
  }, [nextPrayer, now]);

  const chooseProvince = (event) => {
    const city = diyanetCities.find(
      (item) => item.plate === Number(event.target.value),
    );
    if (city) {
      setPrayerLocation({
        ...city,
        province: city.name,
        country: "Türkiye",
      });
    }
  };

  const chooseDistrict = (event) => {
    const location = districts.find((item) => item.path === event.target.value);
    if (location) setPrayerLocation(location);
  };

  return (
    <div className="content-stack">
      <section className="location-selector-row">
        <div>
          <span className="section-kicker">Namaz vakti konumu</span>
          <strong>
            {activeLocation.name}, {activeLocation.country}
          </strong>
        </div>
        <div className="prayer-location-fields">
          <label>
            <span>İl</span>
            <select value={province.plate} onChange={chooseProvince}>
              {diyanetCities.map((city) => (
                <option key={city.plate} value={city.plate}>
                  {city.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>İlçe</span>
            <select
              value={activeLocation.path}
              onChange={chooseDistrict}
              disabled={districtsLoading}
            >
              {districtsLoading && <option>İlçeler yükleniyor…</option>}
              {!districtsLoading &&
                districts.map((location) => (
                  <option key={location.path} value={location.path}>
                    {location.name}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </section>

      <section className="prayer-hero">
        <div className="prayer-copy">
          <span className="hero-kicker">
            <MapPin /> {activeLocation.name}
          </span>
          <h2>{nextPrayer ? `Sıradaki: ${nextPrayer.name}` : "Namaz vakitleri"}</h2>
          <div className="prayer-next-time">{nextPrayer?.time || "--:--"}</div>
          <p>{remaining ? `${remaining} kaldı` : "Vakitler hazırlanıyor…"}</p>
        </div>
        <div className="moon-visual">
          <MoonStar />
          <span className="star one">✦</span>
          <span className="star two">✧</span>
          <span className="star three">✦</span>
        </div>
      </section>

      {prayer.error && (
        <div className="error-banner">
          Namaz vakitleri Diyanet sitesinden alınamadı. İnternet bağlantını
          kontrol et.
        </div>
      )}
      {districtsError && (
        <div className="error-banner">
          İlçe listesi yüklenemedi; il merkezini kullanabilirsin.
        </div>
      )}

      <section className="prayer-grid">
        {entries.map((item) => (
          <article
            className={`prayer-card ${
              nextPrayer?.key === item.key ? "active" : ""
            }`}
            key={item.key}
          >
            <div>
              {item.key === "gunes" ? <Sunrise /> : <MoonStar />}
              <span>{item.name}</span>
            </div>
            <strong>{item.time}</strong>
            {nextPrayer?.key === item.key && <small>Sıradaki vakit</small>}
          </article>
        ))}
      </section>

      <section className="panel prayer-note">
        <BellRing />
        <div>
          <strong>Vakit bildirimleri</strong>
          <span>
            Vakitler doğrudan Diyanet İşleri Başkanlığının resmi sitesinden
            alınır. Namaz konumu Harita ve Hava Durumu seçimlerinden bağımsızdır.
          </span>
        </div>
        <button className="ghost-button" onClick={() => openExternal(pageUrl)}>
          Diyanet’te Aç
        </button>
      </section>
    </div>
  );
}

const availableCities = [
  { name: "İstanbul", country: "Türkiye", zone: "Europe/Istanbul", region: "Avrupa" },
  { name: "Londra", country: "Birleşik Krallık", zone: "Europe/London", region: "Avrupa" },
  { name: "Paris", country: "Fransa", zone: "Europe/Paris", region: "Avrupa" },
  { name: "Berlin", country: "Almanya", zone: "Europe/Berlin", region: "Avrupa" },
  { name: "Roma", country: "İtalya", zone: "Europe/Rome", region: "Avrupa" },
  { name: "Madrid", country: "İspanya", zone: "Europe/Madrid", region: "Avrupa" },
  { name: "Amsterdam", country: "Hollanda", zone: "Europe/Amsterdam", region: "Avrupa" },
  { name: "Brüksel", country: "Belçika", zone: "Europe/Brussels", region: "Avrupa" },
  { name: "Viyana", country: "Avusturya", zone: "Europe/Vienna", region: "Avrupa" },
  { name: "Zürih", country: "İsviçre", zone: "Europe/Zurich", region: "Avrupa" },
  { name: "Atina", country: "Yunanistan", zone: "Europe/Athens", region: "Avrupa" },
  { name: "Moskova", country: "Rusya", zone: "Europe/Moscow", region: "Avrupa" },
  { name: "Dubai", country: "BAE", zone: "Asia/Dubai", region: "Asya ve Orta Doğu" },
  { name: "Riyad", country: "Suudi Arabistan", zone: "Asia/Riyadh", region: "Asya ve Orta Doğu" },
  { name: "Doha", country: "Katar", zone: "Asia/Qatar", region: "Asya ve Orta Doğu" },
  { name: "Kudüs", country: "İsrail", zone: "Asia/Jerusalem", region: "Asya ve Orta Doğu" },
  { name: "Tahran", country: "İran", zone: "Asia/Tehran", region: "Asya ve Orta Doğu" },
  { name: "Karaçi", country: "Pakistan", zone: "Asia/Karachi", region: "Asya ve Orta Doğu" },
  { name: "Yeni Delhi", country: "Hindistan", zone: "Asia/Kolkata", region: "Asya ve Orta Doğu" },
  { name: "Dakka", country: "Bangladeş", zone: "Asia/Dhaka", region: "Asya ve Orta Doğu" },
  { name: "Bangkok", country: "Tayland", zone: "Asia/Bangkok", region: "Asya ve Orta Doğu" },
  { name: "Singapur", country: "Singapur", zone: "Asia/Singapore", region: "Asya ve Orta Doğu" },
  { name: "Cakarta", country: "Endonezya", zone: "Asia/Jakarta", region: "Asya ve Orta Doğu" },
  { name: "Pekin", country: "Çin", zone: "Asia/Shanghai", region: "Asya ve Orta Doğu" },
  { name: "Hong Kong", country: "Hong Kong", zone: "Asia/Hong_Kong", region: "Asya ve Orta Doğu" },
  { name: "Seul", country: "Güney Kore", zone: "Asia/Seoul", region: "Asya ve Orta Doğu" },
  { name: "Tokyo", country: "Japonya", zone: "Asia/Tokyo", region: "Asya ve Orta Doğu" },
  { name: "New York", country: "ABD", zone: "America/New_York", region: "Amerika" },
  { name: "Şikago", country: "ABD", zone: "America/Chicago", region: "Amerika" },
  { name: "Denver", country: "ABD", zone: "America/Denver", region: "Amerika" },
  { name: "Los Angeles", country: "ABD", zone: "America/Los_Angeles", region: "Amerika" },
  { name: "Toronto", country: "Kanada", zone: "America/Toronto", region: "Amerika" },
  { name: "Vancouver", country: "Kanada", zone: "America/Vancouver", region: "Amerika" },
  { name: "Meksiko", country: "Meksika", zone: "America/Mexico_City", region: "Amerika" },
  { name: "Bogota", country: "Kolombiya", zone: "America/Bogota", region: "Amerika" },
  { name: "São Paulo", country: "Brezilya", zone: "America/Sao_Paulo", region: "Amerika" },
  { name: "Buenos Aires", country: "Arjantin", zone: "America/Argentina/Buenos_Aires", region: "Amerika" },
  { name: "Kahire", country: "Mısır", zone: "Africa/Cairo", region: "Afrika" },
  { name: "Kazablanka", country: "Fas", zone: "Africa/Casablanca", region: "Afrika" },
  { name: "Nairobi", country: "Kenya", zone: "Africa/Nairobi", region: "Afrika" },
  { name: "Johannesburg", country: "Güney Afrika", zone: "Africa/Johannesburg", region: "Afrika" },
  { name: "Sidney", country: "Avustralya", zone: "Australia/Sydney", region: "Okyanusya" },
  { name: "Perth", country: "Avustralya", zone: "Australia/Perth", region: "Okyanusya" },
  { name: "Auckland", country: "Yeni Zelanda", zone: "Pacific/Auckland", region: "Okyanusya" },
  { name: "Honolulu", country: "ABD", zone: "Pacific/Honolulu", region: "Okyanusya" },
];

const cityRegions = [...new Set(availableCities.map((city) => city.region))];

export function WorldClockPage() {
  const now = useClock();
  const [cities, setCities] = useLocalStorage("asistanpars.world-clocks", [
    availableCities[0],
    availableCities[1],
    availableCities[2],
    availableCities[3],
  ]);
  const [selectedZone, setSelectedZone] = useState("Asia/Dubai");

  const addCity = () => {
    const city = availableCities.find((item) => item.zone === selectedZone);
    if (city && !cities.some((item) => item.zone === city.zone)) {
      setCities([...cities, city]);
    }
  };

  const getParts = (zone) => {
    const formatter = new Intl.DateTimeFormat("tr-TR", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "long",
      day: "numeric",
      month: "long",
      hourCycle: "h23",
    });
    const values = Object.fromEntries(
      formatter.formatToParts(now).map((part) => [part.type, part.value]),
    );
    return {
      time: `${values.hour}:${values.minute}`,
      seconds: values.second,
      date: `${values.weekday}, ${values.day} ${values.month}`,
    };
  };

  return (
    <div className="content-stack">
      <section className="world-head">
        <div>
          <span className="section-kicker">Aynı dünya, farklı saatler</span>
          <h2>Dünya saatlerin</h2>
        </div>
        <div className="add-city">
          <select
            value={selectedZone}
            onChange={(event) => setSelectedZone(event.target.value)}
          >
            {cityRegions.map((region) => (
              <optgroup key={region} label={region}>
                {availableCities
                  .filter((city) => city.region === region)
                  .map((city) => (
                    <option key={city.zone} value={city.zone}>
                      {city.name}, {city.country}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <button className="primary-button" onClick={addCity}>
            <Plus />
            Şehir Ekle
          </button>
        </div>
      </section>

      <section className="world-grid">
        {cities.map((city, index) => {
          const parts = getParts(city.zone);
          const hour = Number(parts.time.split(":")[0]);
          const night = hour < 7 || hour >= 19;
          return (
            <article
              className={`world-card ${night ? "night" : "day"}`}
              key={city.zone}
            >
              <div className="world-card-top">
                <div className="summary-icon">
                  {night ? <MoonStar /> : <Globe2 />}
                </div>
                <button
                  className="icon-button danger-icon"
                  onClick={() =>
                    setCities(cities.filter((item) => item.zone !== city.zone))
                  }
                >
                  <Trash2 />
                </button>
              </div>
              <span>{city.country}</span>
              <h3>{city.name}</h3>
              <div className="world-time">
                {parts.time}
                <small>{parts.seconds}</small>
              </div>
              <p>{parts.date}</p>
              {index === 0 && <em>Yerel saat</em>}
            </article>
          );
        })}
      </section>
    </div>
  );
}

export function AlarmsPage({ alarms, setAlarms }) {
  const [formOpen, setFormOpen] = useState(false);
  const [time, setTime] = useState("07:30");
  const [label, setLabel] = useState("Günaydın");

  const addAlarm = (event) => {
    event.preventDefault();
    setAlarms([
      ...alarms,
      { id: uid("alarm"), time, label, enabled: true, repeat: "Her gün" },
    ]);
    setFormOpen(false);
  };

  return (
    <div className="clock-tool-layout">
      <section className="section-title-row">
        <div>
          <span className="section-kicker">Güne zamanında başla</span>
          <h2>Alarmların</h2>
        </div>
        <button className="primary-button" onClick={() => setFormOpen(true)}>
          <Plus />
          Alarm Ekle
        </button>
      </section>

      {formOpen && (
        <form className="alarm-form panel" onSubmit={addAlarm}>
          <div className="alarm-time-input">
            <input
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </div>
          <label className="field">
            <span>Alarm adı</span>
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Alarm"
            />
          </label>
          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setFormOpen(false)}
            >
              Vazgeç
            </button>
            <button className="primary-button">
              <Check />
              Kaydet
            </button>
          </div>
        </form>
      )}

      <div className="alarm-list">
        {alarms.map((alarm) => (
          <article className={`alarm-card panel ${alarm.enabled ? "" : "disabled"}`} key={alarm.id}>
            <div className="alarm-bell">
              <AlarmClock />
            </div>
            <div className="alarm-time">{alarm.time}</div>
            <div className="alarm-copy">
              <strong>{alarm.label}</strong>
              <span>{alarm.repeat}</span>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={alarm.enabled}
                onChange={() =>
                  setAlarms(
                    alarms.map((item) =>
                      item.id === alarm.id
                        ? { ...item, enabled: !item.enabled }
                        : item,
                    ),
                  )
                }
              />
              <span />
            </label>
            <button
              className="icon-button danger-icon"
              onClick={() =>
                setAlarms(alarms.filter((item) => item.id !== alarm.id))
              }
            >
              <Trash2 />
            </button>
          </article>
        ))}
        {alarms.length === 0 && !formOpen && (
          <div className="empty-state large panel">
            <AlarmClock />
            <h3>Kurulu alarm yok</h3>
            <p>AsistanPars kapalı görünse bile sistem tepsisinde seni bekler.</p>
            <button className="primary-button" onClick={() => setFormOpen(true)}>
              <Plus />
              İlk Alarmı Kur
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function formatDuration(milliseconds, showHundredths = true) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hundredths = Math.floor((milliseconds % 1000) / 10);
  const base = [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  return showHundredths
    ? `${base}.${String(hundredths).padStart(2, "0")}`
    : base;
}

export function StopwatchPage() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState([]);
  const startRef = useRef(0);
  const baseRef = useRef(0);

  useEffect(() => {
    if (!running) return undefined;
    startRef.current = performance.now();
    const timer = setInterval(() => {
      setElapsed(baseRef.current + performance.now() - startRef.current);
    }, 27);
    return () => clearInterval(timer);
  }, [running]);

  const toggle = () => {
    if (running) baseRef.current = elapsed;
    setRunning(!running);
  };

  const reset = () => {
    setRunning(false);
    setElapsed(0);
    setLaps([]);
    baseRef.current = 0;
  };

  const lap = () => {
    if (elapsed > 0) setLaps([{ time: elapsed, number: laps.length + 1 }, ...laps]);
  };

  return (
    <div className="timer-page">
      <section className="timer-face panel">
        <span className="section-kicker">Kronometre</span>
        <div className="digital-time">{formatDuration(elapsed)}</div>
        <div className="timer-actions">
          <button className="round-button secondary-round" onClick={reset}>
            <RotateCcw />
          </button>
          <button className="round-button primary-round" onClick={toggle}>
            {running ? <CirclePause /> : <CirclePlay />}
          </button>
          <button className="round-button secondary-round" onClick={lap}>
            <Flag />
          </button>
        </div>
      </section>
      {laps.length > 0 && (
        <section className="laps panel">
          <div className="panel-heading">
            <h3>Turlar</h3>
            <span>{laps.length} kayıt</span>
          </div>
          {laps.map((item, index) => {
            const previous = laps[index + 1]?.time || 0;
            return (
              <div key={item.number}>
                <span>Tur {item.number}</span>
                <small>+{formatDuration(item.time - previous, false)}</small>
                <strong>{formatDuration(item.time)}</strong>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

export function CountdownPage() {
  const [seconds, setSeconds] = useState(5 * 60);
  const [remaining, setRemaining] = useState(5 * 60);
  const [running, setRunning] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("10");

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          setRunning(false);
          window.asistan?.showNotification?.({
            title: "Geri sayım tamamlandı",
            body: "Ayarladığın sürenin sonuna geldin.",
          });
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const setPreset = (minutes) => {
    setRunning(false);
    setSeconds(minutes * 60);
    setRemaining(minutes * 60);
  };

  const minutes = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const progress = seconds ? 1 - remaining / seconds : 0;

  return (
    <div className="timer-page">
      <section className="timer-face panel">
        <span className="section-kicker">Geri Sayım</span>
        <div className="countdown-ring" style={{ "--progress": `${progress * 360}deg` }}>
          <div>
            <span>{String(minutes).padStart(2, "0")}</span>
            <em>:</em>
            <span>{String(secs).padStart(2, "0")}</span>
          </div>
        </div>
        <div className="timer-actions">
          <button
            className="round-button secondary-round"
            onClick={() => {
              setRunning(false);
              setRemaining(seconds);
            }}
          >
            <RotateCcw />
          </button>
          <button
            className="round-button primary-round"
            onClick={() => setRunning(!running)}
            disabled={remaining === 0}
          >
            {running ? <CirclePause /> : <CirclePlay />}
          </button>
        </div>
      </section>

      <section className="preset-panel panel">
        <div className="panel-heading">
          <h3>Hazır süreler</h3>
          <Timer />
        </div>
        <div className="preset-grid">
          {[1, 5, 10, 15, 25, 45, 60].map((value) => (
            <button key={value} onClick={() => setPreset(value)}>
              <strong>{value}</strong>
              <span>dakika</span>
              <ChevronRight />
            </button>
          ))}
        </div>
        <form
          className="custom-timer"
          onSubmit={(event) => {
            event.preventDefault();
            setPreset(Math.max(1, Number(customMinutes) || 1));
          }}
        >
          <Clock3 />
          <input
            type="number"
            min="1"
            max="1440"
            value={customMinutes}
            onChange={(event) => setCustomMinutes(event.target.value)}
          />
          <span>dakika</span>
          <button>Ayarla</button>
        </form>
      </section>
    </div>
  );
}
