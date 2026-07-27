import {
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FilePlus2,
  NotebookPen,
  Palette,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { request, uid } from "../lib";

const noteColors = ["mint", "blue", "purple", "orange", "rose"];

export function NotesPage({ notes, setNotes }) {
  const [selectedId, setSelectedId] = useState(notes[0]?.id || null);
  const [query, setQuery] = useState("");

  const selected = notes.find((note) => note.id === selectedId) || null;
  const visibleNotes = notes
    .filter((note) =>
      `${note.title} ${note.content}`
        .toLocaleLowerCase("tr-TR")
        .includes(query.toLocaleLowerCase("tr-TR")),
    )
    .sort((a, b) => (b.pinned === true) - (a.pinned === true) || b.updatedAt - a.updatedAt);

  const createNote = () => {
    const note = {
      id: uid("note"),
      title: "",
      content: "",
      color: noteColors[notes.length % noteColors.length],
      pinned: false,
      updatedAt: Date.now(),
    };
    setNotes([note, ...notes]);
    setSelectedId(note.id);
  };

  const updateNote = (changes) => {
    setNotes(
      notes.map((note) =>
        note.id === selectedId
          ? { ...note, ...changes, updatedAt: Date.now() }
          : note,
      ),
    );
  };

  const removeNote = () => {
    if (!selected) return;
    const next = notes.filter((note) => note.id !== selected.id);
    setNotes(next);
    setSelectedId(next[0]?.id || null);
  };

  return (
    <div className="notes-layout">
      <aside className="notes-list panel">
        <div className="notes-list-head">
          <div>
            <span className="section-kicker">Kütüphane</span>
            <h3>Notlarım</h3>
          </div>
          <button className="icon-button primary-icon" onClick={createNote}>
            <Plus />
          </button>
        </div>
        <label className="field-search simple">
          <Search />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Notlarda ara"
          />
        </label>
        <div className="note-items">
          {visibleNotes.map((note) => (
            <button
              key={note.id}
              className={`${selectedId === note.id ? "active" : ""} note-${note.color}`}
              onClick={() => setSelectedId(note.id)}
            >
              <div>
                <strong>{note.title || "Başlıksız not"}</strong>
                {note.pinned && <Star />}
              </div>
              <span>{note.content || "Yazmaya başla…"}</span>
              <small>
                {new Date(note.updatedAt).toLocaleDateString("tr-TR", {
                  day: "numeric",
                  month: "short",
                })}
              </small>
            </button>
          ))}
          {visibleNotes.length === 0 && (
            <div className="empty-state compact">
              <NotebookPen />
              <strong>Not bulunamadı</strong>
              <span>Yeni bir not oluşturarak başlayabilirsin.</span>
            </div>
          )}
        </div>
      </aside>

      <section className="note-editor panel">
        {selected ? (
          <>
            <div className="editor-toolbar">
              <div className="color-picker">
                <Palette />
                {noteColors.map((color) => (
                  <button
                    key={color}
                    className={`color-dot ${color} ${
                      selected.color === color ? "active" : ""
                    }`}
                    onClick={() => updateNote({ color })}
                    title={color}
                  />
                ))}
              </div>
              <div>
                <button
                  className={`icon-button ${selected.pinned ? "active-icon" : ""}`}
                  onClick={() => updateNote({ pinned: !selected.pinned })}
                  title="Sabitle"
                >
                  <Star />
                </button>
                <button className="icon-button danger-icon" onClick={removeNote}>
                  <Trash2 />
                </button>
              </div>
            </div>
            <input
              className="note-title-input"
              value={selected.title}
              onChange={(event) => updateNote({ title: event.target.value })}
              placeholder="Not başlığı"
            />
            <textarea
              className="note-content-input"
              value={selected.content}
              onChange={(event) => updateNote({ content: event.target.value })}
              placeholder="Aklındakileri yaz…"
            />
            <div className="editor-status">
              <Check />
              Otomatik kaydedildi
            </div>
          </>
        ) : (
          <div className="empty-state large">
            <FilePlus2 />
            <h3>Yeni bir sayfa aç</h3>
            <p>Notlarını, fikirlerini ve yapılacaklarını burada sakla.</p>
            <button className="primary-button" onClick={createNote}>
              <Plus />
              İlk Notu Oluştur
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export function RemindersPage({ reminders, setReminders }) {
  const [formOpen, setFormOpen] = useState(false);
  const tomorrow = new Date(Date.now() + 86_400_000);
  const [form, setForm] = useState({
    title: "",
    note: "",
    date: tomorrow.toISOString().slice(0, 10),
    time: "09:00",
  });

  const addReminder = (event) => {
    event.preventDefault();
    if (!form.title.trim()) return;
    setReminders([
      ...reminders,
      { ...form, id: uid("reminder"), enabled: true, createdAt: Date.now() },
    ]);
    setForm({ ...form, title: "", note: "" });
    setFormOpen(false);
  };

  const sorted = [...reminders].sort(
    (a, b) =>
      new Date(`${a.date}T${a.time}`).getTime() -
      new Date(`${b.date}T${b.time}`).getTime(),
  );

  return (
    <div className="content-stack">
      <section className="section-title-row">
        <div>
          <span className="section-kicker">Planını unutma</span>
          <h2>Anımsatıcıların</h2>
        </div>
        <button className="primary-button" onClick={() => setFormOpen(true)}>
          <Plus />
          Yeni Anımsatıcı
        </button>
      </section>

      {formOpen && (
        <form className="form-panel panel" onSubmit={addReminder}>
          <div className="panel-heading">
            <h3>Yeni anımsatıcı</h3>
            <button
              type="button"
              className="text-button"
              onClick={() => setFormOpen(false)}
            >
              Vazgeç
            </button>
          </div>
          <div className="form-grid">
            <label className="field span-2">
              <span>Başlık</span>
              <input
                autoFocus
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Örn. faturayı öde"
              />
            </label>
            <label className="field">
              <span>Tarih</span>
              <input
                type="date"
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Saat</span>
              <input
                type="time"
                value={form.time}
                onChange={(event) => setForm({ ...form, time: event.target.value })}
              />
            </label>
            <label className="field span-2">
              <span>Açıklama</span>
              <input
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
                placeholder="İsteğe bağlı kısa not"
              />
            </label>
          </div>
          <button className="primary-button form-submit">
            <Bell />
            Anımsatıcıyı Kaydet
          </button>
        </form>
      )}

      <div className="reminder-list">
        {sorted.map((item) => {
          const past =
            new Date(`${item.date}T${item.time}`).getTime() < Date.now();
          return (
            <article
              className={`reminder-card panel ${!item.enabled ? "disabled" : ""}`}
              key={item.id}
            >
              <div className={`reminder-date ${past ? "past" : ""}`}>
                <strong>{new Date(`${item.date}T12:00`).getDate()}</strong>
                <span>
                  {new Date(`${item.date}T12:00`).toLocaleDateString("tr-TR", {
                    month: "short",
                  })}
                </span>
              </div>
              <div className="reminder-copy">
                <span>
                  <Clock3 /> {item.time}
                </span>
                <h3>{item.title}</h3>
                {item.note && <p>{item.note}</p>}
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={() =>
                    setReminders(
                      reminders.map((reminder) =>
                        reminder.id === item.id
                          ? { ...reminder, enabled: !reminder.enabled }
                          : reminder,
                      ),
                    )
                  }
                />
                <span />
              </label>
              <button
                className="icon-button danger-icon"
                onClick={() =>
                  setReminders(reminders.filter((reminder) => reminder.id !== item.id))
                }
              >
                <Trash2 />
              </button>
            </article>
          );
        })}
        {sorted.length === 0 && !formOpen && (
          <div className="empty-state large panel">
            <Bell />
            <h3>Her şeyi aklında tutmak zorunda değilsin</h3>
            <p>AsistanPars zamanı geldiğinde sana bildirim göndersin.</p>
            <button className="primary-button" onClick={() => setFormOpen(true)}>
              <Plus />
              Anımsatıcı Ekle
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const fixedTurkishHolidays = (year) => {
  const fixed = [
    { date: `${year}-01-01`, localName: "Yılbaşı" },
    { date: `${year}-04-23`, localName: "Ulusal Egemenlik ve Çocuk Bayramı" },
    { date: `${year}-05-01`, localName: "Emek ve Dayanışma Günü" },
    { date: `${year}-05-19`, localName: "Atatürk’ü Anma, Gençlik ve Spor Bayramı" },
    { date: `${year}-07-15`, localName: "Demokrasi ve Millî Birlik Günü" },
    { date: `${year}-08-30`, localName: "Zafer Bayramı" },
    { date: `${year}-10-28`, localName: "Cumhuriyet Bayramı Arifesi (yarım gün)" },
    { date: `${year}-10-29`, localName: "Cumhuriyet Bayramı" },
  ];
  const movable = {
    2026: [
      { date: "2026-03-19", localName: "Ramazan Bayramı Arifesi (yarım gün)" },
      { date: "2026-03-20", localName: "Ramazan Bayramı 1. Gün" },
      { date: "2026-03-21", localName: "Ramazan Bayramı 2. Gün" },
      { date: "2026-03-22", localName: "Ramazan Bayramı 3. Gün" },
      { date: "2026-05-26", localName: "Kurban Bayramı Arifesi (yarım gün)" },
      { date: "2026-05-27", localName: "Kurban Bayramı 1. Gün" },
      { date: "2026-05-28", localName: "Kurban Bayramı 2. Gün" },
      { date: "2026-05-29", localName: "Kurban Bayramı 3. Gün" },
      { date: "2026-05-30", localName: "Kurban Bayramı 4. Gün" },
    ],
  };
  return [...fixed, ...(movable[year] || [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
};

export function CalendarPage({ reminders }) {
  const [month, setMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [holidays, setHolidays] = useState([]);

  useEffect(() => {
    let active = true;
    const year = month.getFullYear();
    request(`https://date.nager.at/api/v3/PublicHolidays/${year}/TR`)
      .then((items) => {
        if (active) {
          setHolidays(items.length ? items : fixedTurkishHolidays(year));
        }
      })
      .catch(() => {
        if (active) setHolidays(fixedTurkishHolidays(year));
      });
    return () => {
      active = false;
    };
  }, [month.getFullYear()]);

  const cells = useMemo(() => {
    const firstWeekday = (month.getDay() + 6) % 7;
    const first = new Date(month);
    first.setDate(first.getDate() - firstWeekday);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(first);
      date.setDate(first.getDate() + index);
      return date;
    });
  }, [month]);

  const dateKey = (date) => {
    const year = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${m}-${day}`;
  };

  const nextMonth = (amount) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + amount, 1));

  return (
    <div className="calendar-layout">
      <section className="calendar-panel panel">
        <div className="calendar-head">
          <div>
            <span className="section-kicker">Türkiye takvimi</span>
            <h2>
              {month.toLocaleDateString("tr-TR", {
                month: "long",
                year: "numeric",
              })}
            </h2>
          </div>
          <div>
            <button className="icon-button" onClick={() => nextMonth(-1)}>
              <ChevronLeft />
            </button>
            <button
              className="today-button"
              onClick={() =>
                setMonth(
                  new Date(new Date().getFullYear(), new Date().getMonth(), 1),
                )
              }
            >
              Bugün
            </button>
            <button className="icon-button" onClick={() => nextMonth(1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="calendar-weekdays">
          {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {cells.map((date) => {
            const key = dateKey(date);
            const holiday = holidays.find((item) => item.date === key);
            const reminderCount = reminders.filter((item) => item.date === key).length;
            const today = key === dateKey(new Date());
            return (
              <div
                key={key}
                className={[
                  date.getMonth() !== month.getMonth() ? "outside" : "",
                  today ? "today" : "",
                  holiday ? "holiday" : "",
                ].join(" ")}
              >
                <span>{date.getDate()}</span>
                {holiday && <small title={holiday.localName}>Resmî tatil</small>}
                {reminderCount > 0 && (
                  <em>{reminderCount} anımsatıcı</em>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <aside className="holiday-panel panel">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Resmî günler</span>
            <h3>{month.getFullYear()} Tatilleri</h3>
          </div>
          <CalendarDays />
        </div>
        <div className="holiday-list">
          {holidays.map((holiday) => (
            <div key={`${holiday.date}-${holiday.localName}`}>
              <div className="holiday-date">
                <strong>{new Date(`${holiday.date}T12:00`).getDate()}</strong>
                <span>
                  {new Date(`${holiday.date}T12:00`).toLocaleDateString("tr-TR", {
                    month: "short",
                  })}
                </span>
              </div>
              <div>
                <strong>{holiday.localName}</strong>
                <span>
                  {new Date(`${holiday.date}T12:00`).toLocaleDateString("tr-TR", {
                    weekday: "long",
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
