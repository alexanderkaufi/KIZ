# KIZ – Kinderzuschlag-Schätzer

Statische, browserbasierte Ein-Seiten-Anwendung für eine unverbindliche Orientierung zum Kinderzuschlag. Die Eingaben werden lokal im Browser verarbeitet. Das Modell ersetzt keine Berechnung der Familienkasse.

## Lokal starten

```sh
python3 -m http.server 4173 --directory dist
```

Dann `http://localhost:4173` öffnen. Es werden keine Abhängigkeiten installiert.

## Vereinfachtes Modell

- Höchstens 297 € je Kind und Monat.
- Mindesteinkommensgrenze im Durchschnitt der sechs Monate vor dem Antrag: 600 € für Alleinerziehende, 900 € für Paare.
- Anrechenbares Einkommen des Kindes mindert den Betrag im Modell um 45 Prozent.
- Einkommen der Eltern oberhalb ihres vereinfachten Bedarfs wird nach Erwerbs- und sonstigem Einkommen unterschiedlich angerechnet.
- Die Regelbedarfe und Grenzwerte beziehen sich auf 2026.

## Grenzen

Der Rechner prüft nicht vollständig, ob der gesamte Familienbedarf gedeckt ist. Wohngeld, erhebliches Vermögen, genaue SGB-II-Abzüge und zahlreiche Sonderfälle können das Ergebnis ändern. Die Familienkasse entscheidet verbindlich.

## Offizielle Quellen

- [Bundesagentur für Arbeit: Anspruch, Höhe und Dauer](https://www.arbeitsagentur.de/familie-und-kinder/kinderzuschlag-hoehe-dauer-anspruch)
- [Durchführungsanweisung Kinderzuschlag, Stand 20.02.2026](https://www.arbeitsagentur.de/datei/fw-bkgg_ba013284.pdf)
- [BMAS: Regelbedarfe 2026](https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Leistungen-und-Bedarfe-in-der-Grundsicherung-fuer-Arbeitsuchende/leistungen-und-bedarfe-in-der-grundsicherung-fuer-arbeitsuchende-art.html)

## Öffentliche Website

[Öffentlichen KIZ-Schätzer öffnen](https://kaufmann-dynamics.de/KIZ/).

GitHub Pages veröffentlicht die statischen Dateien aus `dist`.
