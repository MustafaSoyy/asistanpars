import {
  existsSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { join, resolve } from "node:path";

const output = resolve("release", "linux-unpacked");
const executable = join(output, "asistanpars");
const duplicate = join(output, "electron");
const locales = join(output, "locales");

if (!existsSync(executable) || !statSync(executable).isFile()) {
  throw new Error("AsistanPars paket çıktısı bulunamadı.");
}

// electron-builder bazı dosya kopyalarını ana işlem kapandıktan hemen sonra
// tamamlayabildiği için çıktı ağacının oluşmasına kısa süre tanı.
await new Promise((resolveDelay) => setTimeout(resolveDelay, 3000));

const snapshot = () => {
  const rootFiles = readdirSync(output)
    .map((name) => {
      const target = join(output, name);
      return statSync(target).isFile() ? `${name}:${statSync(target).size}` : name;
    })
    .sort()
    .join("|");
  const localeFiles = existsSync(locales)
    ? readdirSync(locales).sort().join("|")
    : "";
  return `${rootFiles}::${localeFiles}`;
};

let previous = "";
let stableChecks = 0;
for (let attempt = 0; attempt < 40 && stableChecks < 6; attempt += 1) {
  const current = snapshot();
  stableChecks = current === previous ? stableChecks + 1 : 0;
  previous = current;
  await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
}

if (existsSync(duplicate) && statSync(duplicate).isFile()) {
  rmSync(duplicate);
}

if (existsSync(locales)) {
  const keep = new Set(["tr.pak", "en-US.pak"]);
  for (const name of readdirSync(locales)) {
    const target = join(locales, name);
    if (!keep.has(name) && statSync(target).isFile()) {
      rmSync(target);
    }
  }
}

console.log("AsistanPars Linux paketi iyileştirildi.");
