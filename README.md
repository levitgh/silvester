# 🎆 Silvester in Leopolds Crib

Raclette-Planung für Silvester: Jede*r meldet sich mit einem Namen an und trägt ein, was er/sie haben möchte.
Gleiche Wünsche landen – auch mit Tippfehlern – in derselben Bubble; je mehr Leute, desto größer. Klick auf eine Bubble zeigt die Namen.

## Einrichten
1. **Firebase Realtime Database** anlegen (kostenlos): console.firebase.google.com → Projekt erstellen → *Build → Realtime Database* → Datenbank erstellen (Standort Belgien/europe-west1, „Gesperrter Modus“).
2. Unter *Regeln* den Inhalt von `database.rules.json` einfügen und veröffentlichen.
3. Die Datenbank-URL (z. B. `https://silvester-xxxx-default-rtdb.europe-west1.firebasedatabase.app`) in `config.js` bei `databaseURL` eintragen.
4. GitHub → Settings → Pages → *Deploy from a branch* → `main` / root.

Ohne `databaseURL` läuft die Seite im Demo-Modus (Daten nur im eigenen Browser).

Name, Adresse, Countdown: alles in `config.js`.
