# Prüfungen

Alles hier wird aus dem Hauptordner des Repos aufgerufen. Bilder und Töne landen in `pruefung/ausgabe/`, dieser Ordner wird nicht mit gespeichert.

## Was man braucht

Die Prüfungen unter `logik/` laufen mit Node allein. Für den Browser kommen drei Pakete dazu:

```bash
npm install --no-save playwright three@0.147.0 verovio@6.4.1
```

Die Skripte in Python brauchen `numpy` und `scipy` (`pegel.py`, `tonhoehe.py`), `lxml` (`schema.py`), `music21` (`werkzeug/testmelodien.py`), `pypdf` und `Pillow` (`werkzeug/`) sowie `ffmpeg`.

## Darf sich nie ändern

Eine Insel, auf die von außen nichts einwirkt, muss sich nach jedem Umbau genauso entwickeln wie vorher. Sonst schreibt eine neue Fassung die Geschichte alter Spielstände um.

| Aufruf | muss ergeben |
|---|---|
| `node pruefung/logik/fingerabdruck.js . 1 2 3 4 77 305086449 9001 424242` | `soll/welten.txt` |
| `node pruefung/logik/stichhash.js .` | `soll/notenstich.txt` |
| `node pruefung/logik/gleich.js . 77 239` (auch `9001 300`, `3 120`, `305086449 39`) | die passende Zeile in `soll/sinfonien.txt` |

## Übrige Prüfungen ohne Browser

| Aufruf | prüft |
|---|---|
| `node pruefung/logik/leben.js VOLK SEED …` | ferne Völker (2 bis 7) über 300 Jahre: Absturz, Bevölkerung, Lücken in Texten |
| `node pruefung/logik/lieder.js SEED` | Tonsysteme und Liedgeschichten der fernen Völker |
| `node pruefung/logik/satzviele.js VON BIS` | Variationensätze aus Flaschenpost-Melodien |
| `node pruefung/logik/flasche_leser.js DATEI …` | was aus einer Notendatei wird |
| `node pruefung/logik/flasche_insel.js SEED …` | Flaschenpost über 300 Jahre |
| `node pruefung/logik/besuch.js SEED JAHRE NAME` | was von einem Landgang in den Legenden bleibt |
| `node pruefung/logik/meer.js SEED JAHRE` | das Meer im Zeitraffer: Inseln, Routen, Schiffe, Fracht, Größe des Spielstands |
| `node pruefung/logik/uebersee.js ANZAHL` | Lieder, die von Volk zu Volk wandern |
| `node pruefung/logik/nachholen.js SEED` | wie lange 300 Jahre Abwesenheit mit Meer dauern |

## Im Browser

`node pruefung/stand.js NAME PORT …` startet die Seite ohne Fenster und bedient sie. `NAME` ist eine Datei aus `seite/`, die erste Zeile dort nennt die weiteren Angaben. Beispiele:

```bash
node pruefung/stand.js konzert 8501
```

```bash
node pruefung/stand.js landgang 8502 390 844 777 handy .45
```

Bilder vom offenen Meer: `node pruefung/stand.js hochsee PORT BREITE HÖHE TEIL`, Teil 0 zeigt das eigene Boot bei Tag, Nacht und Sturm, 1 und 2 die seltsamen Fundstellen, 3 die Inseln der fernen Völker am Horizont, 4 ihre Frachter. `node pruefung/stand.js schiffe PORT` stellt alle Boote nebeneinander.

Die Überfahrt: `node pruefung/stand.js ueberfahrt PORT BREITE HÖHE SEED TEIL`. Teil 0 fotografiert jede Einstellung, 1 fährt in leeres Wasser und zurück, 2 erzwingt Begegnungen (danach `schiff,klavier,…`), 3 verschläft die Reise und fährt wieder heim, 4 zeigt die Stimmkarte für alle acht Tonsysteme, 5 prüft die Ankunft im Boot. Vorgespult wird ohne zu zeichnen, sonst dauert es Minuten. `node pruefung/stand.js ueberfahrt_ton PORT SZENE SEED SEKUNDEN` schneidet den Ton in Echtzeit mit und schreibt auf, um wie viel Cent jede Note gewandert ist; danach mit ffmpeg in WAV wandeln und `pegel.py` darüberlaufen lassen.

Noten und Klang der fernen Völker: `node pruefung/noten_bild.js PORT BREITE SEED` und `node pruefung/ton.js PORT lied VOLK SEED`, danach `python3 pruefung/pegel.py DATEI.wav` für Lautheit und Übersteuerung.

## Werkzeuge

- `werkzeug/klang/` erzeugt die Einzeltöne in `klang/` aus dem SoundFont MuseScore_General (Debian-Paket `musescore-general-soundfont`).
- `werkzeug/druck/` setzt eine Sinfonie als PDF. `binde.py` ersetzt dabei den ganzen Ordner `partituren/`.
- `noten/` enthält selbst geschriebene Testmelodien und absichtlich kaputte Dateien.
