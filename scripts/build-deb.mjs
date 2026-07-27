import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

const projectDir = resolve(".");
const releaseDir = join(projectDir, "release");
const appDir = join(releaseDir, "linux-unpacked");
const executable = join(appDir, "asistanpars");
const stageDir = join(releaseDir, "deb-stage");
const packageJson = JSON.parse(
  readFileSync(join(projectDir, "package.json"), "utf8"),
);

if (process.arch !== "x64") {
  throw new Error(`Bu paket yalnızca x64 için hazırlanır: ${process.arch}`);
}
if (!existsSync(executable) || !statSync(executable).isFile()) {
  throw new Error("Önce hazır Linux paketi oluşturulmalıdır.");
}

const outputFile = join(
  releaseDir,
  `AsistanPars-${packageJson.version}-amd64.deb`,
);
rmSync(stageDir, { recursive: true, force: true });
rmSync(outputFile, { force: true });

const installedAppDir = join(stageDir, "opt", "AsistanPars");
const binDir = join(stageDir, "usr", "bin");
const applicationsDir = join(stageDir, "usr", "share", "applications");
const iconsDir = join(
  stageDir,
  "usr",
  "share",
  "icons",
  "hicolor",
  "512x512",
  "apps",
);
const controlDir = join(stageDir, "DEBIAN");

for (const directory of [
  installedAppDir,
  binDir,
  applicationsDir,
  iconsDir,
  controlDir,
]) {
  mkdirSync(directory, { recursive: true });
}

cpSync(appDir, installedAppDir, { recursive: true });
cpSync(
  join(projectDir, "assets", "asistanpars.png"),
  join(iconsDir, "asistanpars.png"),
);
symlinkSync("/opt/AsistanPars/asistanpars", join(binDir, "asistanpars"));

writeFileSync(
  join(applicationsDir, "asistanpars.desktop"),
  [
    "[Desktop Entry]",
    "Type=Application",
    "Name=AsistanPars",
    "GenericName=Kişisel Yaşam Merkezi",
    "Comment=Harita, haber, not, hava durumu, takvim, saat araçları ve Gemini",
    "Exec=/opt/AsistanPars/asistanpars %U",
    "TryExec=/opt/AsistanPars/asistanpars",
    "Icon=asistanpars",
    "Terminal=false",
    "Categories=Utility;Office;Network;",
    "StartupNotify=true",
    "StartupWMClass=AsistanPars",
    "Keywords=asistan;not;takvim;hava;döviz;alarm;gemini;",
    "",
  ].join("\n"),
);

const installedSize = Math.ceil(
  Number(
    spawnSync("du", ["-sk", installedAppDir], {
      encoding: "utf8",
    }).stdout.split(/\s+/)[0],
  ),
);

writeFileSync(
  join(controlDir, "control"),
  [
    "Package: asistanpars",
    `Version: ${packageJson.version}`,
    "Section: utils",
    "Priority: optional",
    "Architecture: amd64",
    "Maintainer: AsistanPars",
    `Installed-Size: ${installedSize}`,
    "Depends: libgtk-3-0 | libgtk-3-0t64, libnotify4, libnss3, libxss1, libxtst6, xdg-utils, libatspi2.0-0, libuuid1, libsecret-1-0, libasound2 | libasound2t64, libgbm1",
    "Recommends: libayatana-appindicator3-1 | libappindicator3-1",
    `Homepage: ${packageJson.homepage}`,
    "Description: Pardus için kişisel yaşam ve yapay zekâ merkezi",
    " Harita, haberler, notlar, hava durumu, piyasalar, anımsatıcılar,",
    " takvim, namaz vakitleri, dünya saati, alarm ve zaman araçları.",
    "",
  ].join("\n"),
);

const postinst = join(controlDir, "postinst");
writeFileSync(
  postinst,
  [
    "#!/bin/sh",
    "set -e",
    "chmod 4755 /opt/AsistanPars/chrome-sandbox 2>/dev/null || true",
    "command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database /usr/share/applications || true",
    "command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true",
    "exit 0",
    "",
  ].join("\n"),
);
chmodSync(postinst, 0o755);

const postrm = join(controlDir, "postrm");
writeFileSync(
  postrm,
  [
    "#!/bin/sh",
    "set -e",
    "command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database /usr/share/applications || true",
    "command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t -f /usr/share/icons/hicolor || true",
    "exit 0",
    "",
  ].join("\n"),
);
chmodSync(postrm, 0o755);

const result = spawnSync(
  "dpkg-deb",
  ["--build", "--root-owner-group", stageDir, outputFile],
  { encoding: "utf8", stdio: "inherit" },
);
if (result.status !== 0) {
  throw new Error("Pardus .deb paketi oluşturulamadı.");
}

rmSync(stageDir, { recursive: true, force: true });
console.log(`Hazır Pardus paketi: ${outputFile}`);
