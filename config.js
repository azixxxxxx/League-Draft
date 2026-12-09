// Configuration de League Draft (aucune dépendance).
// Ordre de lecture de la clé Riot : variable d'environnement / fichier .env, puis key.txt (ancien système).
const fs = require("fs"), path = require("path");

// Mini lecteur de .env : lignes CLE=valeur, # pour les commentaires.
// Une variable déjà définie dans l'environnement n'est jamais écrasée.
function loadEnvFile(file) {
  let txt;
  try { txt = fs.readFileSync(file, "utf8"); } catch { return; }
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    if (!(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}
loadEnvFile(path.join(__dirname, ".env"));

const KEY_RE = /RGAPI-[A-Za-z0-9-]+/;
let KEY = ((process.env.RIOT_API_KEY || "").match(KEY_RE) || [""])[0];
let KEY_SOURCE = ".env";

if (!KEY) {
  try {
    // On retire les caractères invisibles (encodage Windows) avant d'extraire la clé
    const txt = fs.readFileSync(path.join(__dirname, "key.txt"), "utf8").replace(/\0/g, "");
    KEY = (txt.match(KEY_RE) || [""])[0];
    KEY_SOURCE = "key.txt";
  } catch {}
}
if (!KEY) {
  console.error("Clé Riot introuvable. Crée un fichier .env avec la ligne RIOT_API_KEY=RGAPI-... (voir .env.example),");
  console.error("ou garde l'ancien fichier key.txt à côté de server.js.");
  process.exit(1);
}

const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d);

module.exports = {
  KEY, KEY_SOURCE,
  PORT: num(process.env.PORT, 3000),
  // 127.0.0.1 = accessible seulement depuis ton PC. Mets HOST=0.0.0.0 dans .env pour ouvrir au réseau local.
  HOST: process.env.HOST || "127.0.0.1",
  DB_FILE: process.env.DB_FILE || path.join(__dirname, "league-draft.sqlite"),
  // Limites appliquées par région, avec une marge sous celles d'une clé de développement (20/s et 100/2 min)
  RATE_1S: num(process.env.RIOT_RATE_1S, 18),
  RATE_2M: num(process.env.RIOT_RATE_2M, 95),
  // Suivi automatique des rangs (0 = désactivé) : toutes les N minutes, relève le rang des joueurs vus récemment
  TRACK_INTERVAL_MIN: Number(process.env.TRACK_INTERVAL_MIN) > 0 ? Number(process.env.TRACK_INTERVAL_MIN) : 0,
  COLLECT: process.env.COLLECT !== "0",
  COLLECT_RESERVE: Math.min(.9, Math.max(0, Number(process.env.COLLECT_RESERVE ?? .15))),
  COLLECT_CONCURRENCY: num(process.env.COLLECT_CONCURRENCY, 4),
  COLLECT_DAYS: num(process.env.COLLECT_DAYS, 14),
  COLLECT_KEEP_DAYS: num(process.env.COLLECT_KEEP_DAYS, 45),
  COLLECT_PLATFORMS: (process.env.COLLECT_PLATFORMS || "euw1,eun1,tr1,na1,br1,la1,la2,kr,jp1,oc1,vn2,tw2,sg2,ph2,th2").split(",").map(s => s.trim()).filter(Boolean),
  TRACK_MAX_PLAYERS: num(process.env.TRACK_MAX_PLAYERS, 20),
  TIMEOUT_MS: num(process.env.RIOT_TIMEOUT_MS, 8000),
  MAX_QUEUE: num(process.env.RIOT_MAX_QUEUE, 150),
  QUEUE_WAIT_MS: num(process.env.RIOT_QUEUE_WAIT_MS, 30000)
};
