# Shiny Hunt Tracker v3

Neu:
- Neutraler Titel für alle Pokémon-Versionen
- Home-Symbol mit drei Shiny-Sternen
- Gesamtstatistik für Shinys, Resets und benötigte Gesamtzeit
- Übersichtliche Historienkarten
- Zeit, Resets und Chance pro abgeschlossenem Hunt
- Suche und Filter nach Pokémon-Version
- Notizen für abgeschlossene Hunts
- Fortschrittsbalken und nächste Wahrscheinlichkeitsmarke
- Bilder und spätere Bearbeitung
- Übernahme älterer lokal gespeicherter Daten

Zur Aktualisierung dieselbe Netlify-Seite verwenden, damit die Home-Bildschirm-Verknüpfung erhalten bleibt.


## Version 4
- Hunt-Art: Direkter Hunt oder Wild Encounter
- Frei eingegebener Ziel-Pokémon-Name
- Wild-Ansicht in der gewünschten Reihenfolge
- Getrennte Zähler für alle Begegnungen und Ziel-Pokémon
- Farbdynamische Wahrscheinlichkeitsbalken:
  - unter 50 % Rot
  - ab 50 % Orange
  - ab 75 % Gelb
  - ab 90 % Grün
- Zufälliges Shiny kann gespeichert werden, ohne den Ziel-Hunt zu beenden


## Version 5
- Alle Wahrscheinlichkeitsbalken wechseln dynamisch:
  - unter 50 % Rot
  - ab 50 % Orange
  - ab 75 % Gelb
  - ab 90 % Grün
  - ab 99 % Gold mit dezentem Schimmereffekt
- Unter jedem Balken wird automatisch nur der nächste Meilenstein angezeigt:
  50 %, 75 %, 90 % oder 99 %


## Version 6
- Direkter Hunt hat nur noch +1, −1 und Pause.
- Neue Hunt-Art „Casino / Game Corner“.
- Individuelle Anzahl Pokémon pro Einkauf/Check-Durchgang.
- Casino-Button addiert die gespeicherte Menge mit einem Tipp.
- Wild-Ansicht auf iPhone deutlich kompakter.
- Erklärung und nächster Prozent-Meilenstein stehen in getrennten, einzeiligen Zeilen.
- Gesamtstatistik nach Pokémon-Version oder über alle Versionen filterbar.
- Vollständiger App-Daten-Reset mit doppelter Sicherheitsabfrage.


## Version 8
- Wild-Hunt-Zeitkarte deutlich kompakter.
- Wahrscheinlichkeitsanzeige erklärt nun ausdrücklich:
  1× Odds entspricht bei unabhängigen Versuchen etwa 63,21 %, nicht 100 %.
- Die 50-%-Marke bei 1:8192 liegt korrekt bei 5.678 Versuchen.
- Optionale erwartete Begegnungsquote für Wild Hunts.
- Laufende tatsächliche Ziel-Begegnungsquote.
- Anzeige der Abweichung in Prozentpunkten:
  über, unter oder ungefähr auf Erwartung.


## Version 9 – UI Polish

### Einheitliche Begriffe
- Shiny
- Wild Hunt
- Direct Hunt
- Casino Hunt
- Random Shiny
- Living Dex
- Soft Reset

### Zahlenformat
- Tausender: 8.192
- Prozent: 8,40 %
- Zeit: HH:MM:SS

### Begegnungsquote
42 von 500 Begegnungen

Erwartet 10 % │ Aktuell 8,40 %

### Odds-Fortschritt
Der Balken zeigt den Fortschritt bis 1× Odds.
100 % = genau die eingestellten Odds (z. B. 8.192).
Werte über 100 % laufen weiter (150 %, 200 %, ...).

### Einheitliche Trenner
Verwendet wird überall das Zeichen:
│

## Version 10
- Living Dex vorerst entfernt.
- Casino-Modus heißt überall nur noch „Casino“.
- „Shiny“ in allen sichtbaren Texten einheitlich großgeschrieben.
- Odds-Karten verwenden keine kumulierte Fangwahrscheinlichkeit mehr.
- 1× Odds entspricht nun 100 % Fortschritt; Werte über 100 % werden weiter numerisch angezeigt.
- Altes 50-%-Zwischenziel entfernt.
- Begegnungsquote: „Erwartet … % │ Aktuell … %“ ohne Interpretation.


## Version 17 – echte iOS-Tabbar
- Vier feste Tabs: Hunts, Historie, Statistik und Einstellungen.
- Statistik und Einstellungen sind eigene Ansichten statt schwebender Dialoge.
- Die Tabbar sitzt bündig am unteren Bildschirmrand und berücksichtigt die iPhone Safe Area.
- Der Inhalt endet oberhalb der Tabbar und wird beim Scrollen nicht überdeckt.
- Blur-/Glass-Effekt und klare aktive Hervorhebung.


## Version 18
- Statistik ist der erste Tab und die Standardansicht beim App-Start.
- Ausführliches Dashboard mit Ziel-Shinys, Random Shinys, aktiven Hunts, Durchschnittswerten und bisherigen Hunt-Werten.
- Hunts, Historie und Einstellungen folgen rechts daneben.


## Version 19
- Zähler-, Korrektur- und Pause-Buttons behalten die aktuelle Scrollposition bei.
- Daten-Updates rendern die Ansicht neu, ohne automatisch nach oben zu springen.
- Nur ein bewusster Tabwechsel scrollt weiterhin an den Seitenanfang.


## Version 21
- Dashboard-Karte „Aktive Hunts“ öffnet direkt den Hunts-Tab.
- Abgeschlossene Wild Hunts zeigen verknüpfte Random Shinys namentlich.
- Die Namen der Random Shinys sind anklickbar und direkt bearbeitbar.
- Zugehöriger Hunt-Name kann in der Historie nachträglich geändert werden.
- Eine Hunt-Namensänderung wird auf alle Einträge mit derselben Hunt-ID übertragen.


## Version 22
- Dashboard zeigt den zuletzt gespielten Hunt mit Bild, Typ, Zähler, Zeit und Fortsetzen-Button.
- Wild, Direct und Casino erhalten klarere Farben und Icons.
- Aktive Hunts zeigen hochgeladene Vorschaubilder oder Typ-Platzhalter.
- Schnellster Fund und längster Hunt sind anklickbar.
- Casino-Batch-Taste ist vollbreit und größer; Pause steht separat darunter.


## Version 23
- Dashboard-Typografie für Durchschnittszeit pro Shiny vereinheitlicht.
- Rekorde öffnen eine Detailansicht statt direkt den Bearbeitungsdialog.
- In der Detailansicht gibt es weiterhin einen separaten Bearbeiten-Button.
- Vorschaubilder bei schnellstem Fund und längstem Hunt.
- „Hunt fortsetzen“ über die volle Kartenbreite sauber integriert.
- Zuletzt gespielter Hunt zeigt einen Odds-Fortschrittsbalken.


## Version 24
- Verifizierte Rekord-Detailansicht statt direkter Bearbeitung.
- Echte Vorschaubilder in den Karten „Schnellster Fund“ und „Längster Hunt“.
- Sichtbarer Odds-Fortschrittsbalken beim zuletzt gespielten Hunt.
- Sauber ausgerichteter, vollbreiter Button „Hunt fortsetzen“.
- Kleinere, einheitliche Typografie für „Ø Zeit pro Shiny“.
- Service-Worker-Cache auf v24 erhöht, damit iPhone/PWA die Änderungen neu lädt.


## Version 25
- Mehrere Benutzerprofile mit schneller Auswahl oben in der App.
- Jedes Profil besitzt getrennte aktive Hunts, Historie, Statistiken, Bilder und Einstellungen.
- Profile können erstellt, umbenannt, mit einem Symbol versehen und gelöscht werden.
- Bestehende App-Daten werden automatisch dem ersten Profil „Du“ zugeordnet.
- Service-Worker-Cache auf v25 erhöht.


## Version 26
- Profilanzeige oben klarer als „Aktiver Spieler“ beschriftet.
- Zeigt den Profilnamen direkt auf dem Dashboard, z. B. „Player 1“.
- Darunter steht der aktuell zugehörige Hunt samt Hunt-Typ.
- Erstes Standardprofil heißt jetzt „Player 1“ statt „Du“.
- Service-Worker-Cache auf v26 erhöht.


## Version 27
- Profilanzeige oben auf die gewünschte Minimalvariante reduziert.
- Angezeigt werden nur „Aktiver Spieler“ und der Profilname.
- Hunt-Name und Hunt-Typ wurden aus der Kopfzeile entfernt.
- Dashboard, Statistiken und Profil-Auswahl bleiben ansonsten unverändert.
- Service-Worker-Cache auf v27 erhöht.


## Version 28
- App startet wieder direkt auf dem Statistik-Dashboard.
- Profil-Auswahl oben funktioniert per Klick.
- Neuer sichtbarer Button „＋ Spieler“ neben dem aktiven Profil.
- Spieler-Verwaltung zusätzlich in den Einstellungen.
- Neue Profile können angelegt und bestehende umbenannt werden.
- „Ø Zeit pro Shiny“ mittiger und mit mehr Innenabstand ausgerichtet.
- Service-Worker-Cache auf v28 erhöht.

## Version 29
- Voll funktionsfähiger Item-Hunt-Typ.
- Item, Pokémon und individuelle Itemchance werden beim Erstellen erfasst.
- Odds werden automatisch aus der Prozentchance berechnet.
- Zähler erfasst gefangene Pokémon; Abschluss über „Item gefunden“.
- Eigene Item-Seite über die neue Dashboard-Karte.
- Item-Fänge, Item-Zeit, Historie und Durchschnitte sind vollständig von Shiny-Statistiken getrennt.


## v34
- Random-Shiny-Zeit wird sofort als eigener Fund in Zeit gesamt berücksichtigt.
- Ziel-Shiny-Zeit wird beim Abschluss zusätzlich vollständig berücksichtigt.
- Durchschnittszeit pro Shiny verwendet alle Ziel- und Random-Shinys.
- Schnellster Hunt und Längster Hunt öffnen den zugehörigen Historieneintrag.
