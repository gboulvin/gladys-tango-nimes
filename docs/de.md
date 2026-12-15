# Tango Nîmes

Tango-Busnetz von Nîmes Métropole: Störungsmeldungen und Fahrzeuge im Einsatz, aus den öffentlichen Echtzeit-Feeds.

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suche **Tango Nîmes** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Kein Konto und kein API-Schlüssel: Die Standardwerte lesen die öffentlichen GTFS-RT-Feeds des Netzes (veröffentlicht auf transport.data.gouv.fr). Du kannst die **URL des Meldungen-Feeds**, die **URL des Positions-Feeds**, die **verfolgten Linien** (Linien-IDs durch Kommas getrennt, leer für das ganze Netz) und das **Aktualisierungsintervall** ändern. Die Schaltfläche **Feeds testen** prüft sie.

## Verwendung

Füge das Gerät **Tango Nîmes network** im Tab „Erkennung“ hinzu: Es hat zwei Zähler, _Aktive Meldungen_ und _Fahrzeuge im Einsatz_, mit Verlauf.

## Szenen und Dashboards

- **Auslöser** „Neue Störungsmeldung“: wird ausgelöst, wenn eine neue Meldung erscheint (Filter nach Linie; Variablen `line`, `title`, `description`). Beim Start bereits aktive Meldungen lösen ihn nicht aus.
- **Aktion** „Tango-Netz aktualisieren“: liest die Feeds jetzt und liefert `alerts` und `vehicles`.
- **Widget** „Tango-Netz“: Zähler, letzte Meldung und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Frage im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-tango-nimes/issues).
