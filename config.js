// ===== Hier alles Wichtige zum Anpassen =====
export const CONFIG = {
  title: "Silvester in Leopolds Crib",
  location: "Leopolds Crib",
  address: "Hertzstraße 15",
  // Wird nur für den Google-Maps-Link benutzt
  mapsQuery: "Hertzstraße 15, Braunschweig",
  // Countdown-Ziel (lokale Zeit)
  countdownTo: "2027-01-01T00:00:00",

  // Spotify-Playlist (Link über "Mitwirkende einladen" erstellen – gilt 7 Tage, dann neu erzeugen und hier ersetzen)
  playlistURL: "https://open.spotify.com/playlist/6iaJzR0U24ZxQTaUF7RKzg?si=f59c597750ab41d6&pt=fdd569e040fa4a3c781f3dc4edea0b82",

  // Firebase Realtime Database – nur die URL eintragen, z. B.
  // "https://silvester-xxxx-default-rtdb.europe-west1.firebasedatabase.app"
  // Leer lassen = Demo-Modus (Daten nur in diesem Browser gespeichert).
  databaseURL: "https://silvester-leopold-default-rtdb.europe-west1.firebasedatabase.app",
};
