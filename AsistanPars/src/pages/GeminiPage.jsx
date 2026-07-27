import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { openExternal } from "../lib";

const GEMINI_URL = "https://gemini.google.com/app";

function GeminiPage() {
  const webviewRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview) return undefined;

    const start = () => setFailed(false);
    const fail = () => {
      setFailed(true);
    };

    webview.addEventListener("did-start-loading", start);
    webview.addEventListener("did-fail-load", fail);
    return () => {
      webview.removeEventListener("did-start-loading", start);
      webview.removeEventListener("did-fail-load", fail);
    };
  }, []);

  return (
    <div className="browser-shell">
      <div className="webview-wrap">
        {failed && (
          <div className="webview-error">
            <h3>Gemini sayfası yüklenemedi</h3>
            <p>Bağlantını kontrol et veya Gemini’yi sistem tarayıcısında aç.</p>
            <button className="primary-button" onClick={() => openExternal(GEMINI_URL)}>
              <ExternalLink />
              Tarayıcıda Aç
            </button>
          </div>
        )}
        <webview
          ref={webviewRef}
          className="gemini-webview"
          src={GEMINI_URL}
          partition="persist:gemini"
          allowpopups="true"
          useragent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        />
      </div>
    </div>
  );
}

export default GeminiPage;
