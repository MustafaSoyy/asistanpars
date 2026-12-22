import { useEffect, useMemo, useState } from "react";

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn("Yerel kayıt başarısız:", error);
    }
  }, [key, value]);

  return [value, setValue];
}

export function useClock(interval = 1000) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}

export async function request(url, { text = false } = {}) {
  if (window.asistan?.request) {
    const result = await window.asistan.request(url, {
      accept: text
        ? "text/html, application/xhtml+xml, application/rss+xml, application/xml, text/xml, text/plain"
        : "application/json",
    });
    return text ? result.text : JSON.parse(result.text);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`İstek başarısız (${response.status})`);
    return await (text ? response.text() : response.json());
  } finally {
    clearTimeout(timeout);
  }
}

export function openExternal(url) {
  if (window.asistan?.openExternal) return window.asistan.openExternal(url);
  window.open(url, "_blank", "noopener,noreferrer");
}

export function formatDate(date, options = {}) {
  return new Intl.DateTimeFormat("tr-TR", options).format(date);
}

export function formatTime(date, withSeconds = false) {
  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
  }).format(date);
}

export function uid(prefix = "item") {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function useAsync(factory, deps) {
  const [state, setState] = useState({
    loading: true,
    data: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    Promise.resolve()
      .then(factory)
      .then((data) => {
        if (active) setState({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (active) setState({ loading: false, data: null, error });
      });
    return () => {
      active = false;
    };
  }, deps);

  return state;
}

export function useMemoDate(value) {
  return useMemo(() => new Date(value), [value]);
}

export const weatherCodes = {
  0: ["Açık", "☀️"],
  1: ["Çoğunlukla açık", "🌤️"],
  2: ["Parçalı bulutlu", "⛅"],
  3: ["Kapalı", "☁️"],
  45: ["Sisli", "🌫️"],
  48: ["Kırağılı sis", "🌫️"],
  51: ["Hafif çiseleme", "🌦️"],
  53: ["Çiseleme", "🌦️"],
  55: ["Yoğun çiseleme", "🌧️"],
  61: ["Hafif yağmur", "🌦️"],
  63: ["Yağmurlu", "🌧️"],
  65: ["Şiddetli yağmur", "🌧️"],
  71: ["Hafif kar", "🌨️"],
  73: ["Karlı", "🌨️"],
  75: ["Yoğun kar", "❄️"],
  80: ["Sağanak", "🌦️"],
  81: ["Sağanak", "🌧️"],
  82: ["Şiddetli sağanak", "⛈️"],
  95: ["Gök gürültülü", "⛈️"],
  96: ["Dolu fırtınası", "⛈️"],
  99: ["Şiddetli dolu", "⛈️"],
};

export const defaultLocation = {
  name: "İstanbul",
  latitude: 41.0082,
  longitude: 28.9784,
  country: "Türkiye",
  timezone: "Europe/Istanbul",
};

export function getNextAlarmTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  if (date.getTime() <= Date.now()) date.setDate(date.getDate() + 1);
  return date.getTime();
}
