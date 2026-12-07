# Résultats FDJ

Die Ergebnisse von **Loto** und **EuroMillions** in Gladys: die Zahlen der letzten Ziehung, die Gewinnquoten je Rang, Datum und Jackpot der nächsten Ziehung und was Ihr eigener Tipp gewonnen hat.

Die Ergebnisse stammen aus den öffentlichen FDJ-Ergebnissen, die auch [fdj.fr](https://www.fdj.fr/jeux-de-tirage/loto/resultats) anzeigt: kein Konto, kein Schlüssel. Die Ziehungen Super Loto und Grand Loto werden zusammen mit dem Loto verfolgt.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Résultats FDJ** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.
4. Fügen Sie im Tab **Erkennung** die Geräte **Loto (FDJ)** und **EuroMillions (FDJ)** hinzu. Die Ergebnisse werden nur für hinzugefügte Geräte gelesen.

## Konfiguration

Alle Felder sind optional:

- **Mein Loto-Tipp**: 5 Zahlen von 1 bis 49, dann `+` und die Chance-Zahl von 1 bis 10, z. B. `3 5 20 28 31 + 9`.
- **Mein EuroMillions-Tipp**: 5 Zahlen von 1 bis 50, dann `+` und die 2 Sterne von 1 bis 12, z. B. `2 10 16 36 50 + 9 10`.
- **Aktualisierungsintervall**: wie oft die Ergebnisse gelesen werden, in Minuten (standardmäßig 30, 10 bis 720).

Die Schaltfläche **Ergebnisse jetzt lesen** zeigt die letzten Ziehungen an und prüft, ob Ihre Tipps richtig geschrieben sind.

Der Tipp wird nur gegen die Hauptziehung geprüft: Die Optionen (zweite Loto-Ziehung, Joker+, Étoile+, My Million) sind eigene Spiele.

## Geräte

Jedes Spiel ist ein Gerät mit diesen schreibgeschützten Funktionen:

| Funktion            | Beispiel              |
| ------------------- | --------------------- |
| Letzte Ziehung      | `3 5 20 28 31 + 9`    |
| Datum der Ziehung   | `2026-12-05`          |
| Nächste Ziehung     | `2026-12-07 20:55`    |
| Nächster Jackpot    | `2000000` €           |
| Rang meines Tipps   | `3 + Chance` oder `-` |
| Gewinn meines Tipps | `37.7` €              |

Rang und Gewinn Ihres Tipps werden veröffentlicht, sobald die Gewinnquoten der Ziehung bekannt sind, einige Minuten nach den Zahlen.

## Szenen und Dashboards

**Auslöser** (nach Spiel filterbar):

- **Neue Ziehung**: Die Zahlen einer neuen Ziehung sind veröffentlicht. Variablen: Spiel, Name und Datum der Ziehung, Gewinnzahlen, Zahlen, Chance-Zahl oder Sterne, Jackpot, Anzahl der Jackpot-Gewinner.
- **Mein Tipp hat gewonnen**: Der Tipp aus der Konfiguration hat bei der letzten Ziehung gewonnen. Variablen: Spiel, Datum, Gewinnzahlen, Rang, Gewinn, richtige Zahlen, richtige Chance/Sterne.

Jeder Auslöser wird pro Ziehung nur einmal ausgelöst, auch nach einem Neustart. Am Tag der Installation löst die aktuelle Ziehung keinen aus.

**Aktionen**:

- **FDJ-Ergebnisse lesen**: liest die letzte Ziehung und den nächsten Jackpot eines Spiels für die folgenden Aktionen (z. B. eine Nachricht mit den Gewinnzahlen senden).
- **Tipp prüfen**: prüft einen beliebigen Tipp gegen die letzte Ziehung eines Spiels; liefert, ob er gewonnen hat, seinen Rang und seinen Gewinn.

Zum Beispiel: Auslöser „Mein Tipp hat gewonnen“, dann eine Nachricht mit Rang und Gewinn.

**Widget**: **FDJ-Ergebnisse** zeigt für das gewählte Spiel die letzte Ziehung, die Quoten je Rang, die nächste Ziehung und ihren Jackpot, das Ergebnis Ihres Tipps, eine Schaltfläche zum Aktualisieren und einen Link zu fdj.fr.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Forum der Gladys-Community](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/issues).

Diese Integration ist nicht mit der FDJ verbunden. Maßgeblich sind die offiziellen Ergebnisse: Prüfen Sie einen Gewinn immer auf [fdj.fr](https://www.fdj.fr) oder bei Ihrer Annahmestelle. Glücksspiel birgt Risiken: Verschuldung, Isolation, Sucht.
