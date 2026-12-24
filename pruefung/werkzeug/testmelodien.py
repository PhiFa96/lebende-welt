# Eigene Testmelodien als MusicXML (music21 schreibt sie wie ein Notenprogramm)
from music21 import stream, note, chord, key, meter, tempo, metadata, instrument, duration, tie, expressions, clef, bar
import sys, os
Z = sys.argv[1]
def st(titel, von, ts, ks, bpm, takte, ref=1.0, inst=None, auf=None, mode=None):
    s = stream.Score(); s.metadata = metadata.Metadata(); s.metadata.title = titel; s.metadata.composer = von
    p = stream.Part(); p.partName = 'Gesang'
    if inst: p.insert(0, inst)
    nr = 0 if auf else 1
    alle = ([auf] if auf else []) + takte
    for i, T in enumerate(alle):
        m = stream.Measure(number=nr + i)
        if i == 0:
            m.insert(0, key.Key(ks[0], ks[1]) if isinstance(ks, tuple) else key.KeySignature(ks)); m.insert(0, meter.TimeSignature(ts)); m.insert(0, tempo.MetronomeMark(number=bpm, referent=ref))
            if auf: m.paddingLeft = meter.TimeSignature(ts).barDuration.quarterLength - sum(x[1] for x in auf)
        for x in T:
            n = note.Rest(quarterLength=x[1]) if x[0] is None else chord.Chord(x[0], quarterLength=x[1]) if isinstance(x[0], list) else note.Note(x[0], quarterLength=x[1])
            if len(x) > 2 and x[2]:
                if x[2] == '~': n.tie = tie.Tie(x[3])
                else: n.lyric = x[2]
            m.append(n)
        p.append(m)
    s.insert(0, p); return s
w = lambda s, n: s.write('musicxml', fp=os.path.join(Z, n + '.musicxml'))
# 1 Auftakt, g-Moll, Text mit Silben, Triolen, Überbindung
t = 1/3
w(st('Winterlied', 'P. Muster', '3/4', ('g', 'minor'), 96, [
 [('G4', 2, 'ist'), ('A4', .5, 'schon'), ('B-4', .5, 'viel')],
 [('C5', t, 'zu-'), ('B-4', t, '-ti-'), ('A4', t, '-ef'), ('G4', 1, 'im'), ('F#4', 1, 'Schnee,')],
 [('G4', 3, '~', 'start')], [('G4', 1, '~', 'stop'), ('D5', 1, 'wir'), ('D5', 1, 'ge-')],
 [('E-5', 1.5, '-hen'), ('D5', .5, 'nicht'), ('C5', 1, 'nach')], [('B-4', 1, 'Haus,'), ('A4', 1, 'wir'), ('G4', 1, 'blei-')],
 [('A4', 2, '-ben'), ('D4', 1, 'am')], [('G4', 3, 'See.')]], auf=[('D4', 1, 'Es')]), 'triole')
# 2 5/4, D-Dorisch ohne Vorzeichen, Vorzeichen b
w(st('Fünf Schritte', '', '5/4', 0, 132, [[('D4', 1), ('F4', 1), ('G4', 1), ('A4', 2)], [('B4', 1), ('A4', 1), ('G4', 1), ('F4', 1), ('E4', 1)], [('D4', 1.5), ('E4', .5), ('F4', 1), ('B-4', 2)], [('A4', 1), ('C5', 1), ('A4', 1), ('G4', 1), ('E4', 1)], [('F4', 2), ('E4', 1), ('C4', 2)], [('D4', 5)]]), 'fuenf')
# 3 Klavier: Akkorde, chromatisch, 7/8
w(st('Sieben', '', '7/8', 2, 180, [[('F#4', 1), (['D4', 'A4'], 1), ('B4', 1.5)], [('A4', .5), ('G#4', .5), ('A4', 1), ('F#4', 1.5)], [('E4', 1), ('G4', 1), ('B4', 1.5)], [('A4', 1), ('E4', 1), ('D4', 1.5)]], ref=.5), 'sieben')
# 4 Klarinette in B, klingend F-Dur; music21 rechnet beim Schreiben um
from music21 import note as N
k = st('Klarinette', '', '4/4', ('F', 'major'), 100, [[('F4', 1), ('A4', 1), ('C5', 2)], [('D5', 1), ('C5', .5), ('B-4', .5), ('A4', 2)], [('G4', 1), ('B-4', 1), ('E4', 1), ('G4', 1)], [('F4', 4)]], inst=instrument.Clarinet()); k2 = k.toWrittenPitch(); w(k2, 'klarinette')
# 5 lang: 40 Takte C-Dur 4/4 mit Taktwechsel
w(st('Lang', '', '4/4', ('C', 'major'), 120, [[(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'][(i * 3) % 8], 1), ('G4', 1), ('E4', 2)] for i in range(39)] + [[('C4', 4)]]), 'lang')
# 6 6/8 mit Auftakt und punktierter Viertel als Zählzeit
w(st('Schaukel', 'Jemand', '6/8', ('E-', 'major'), 66, [[('E-4', 1, 'Wind'), ('G4', .5, 'und'), ('B-4', 1, 'Meer'), ('G4', .5, 'sind')], [('A-4', 1.5, 'heut'), ('F4', 1, 'da'), ('D4', .5, 'und')], [('E-4', 1, 'mor-'), ('F4', .5, '-gen'), ('G4', 1, 'nicht'), ('F4', .5, 'mehr')], [('E-4', 2.5, 'da.')]], ref=1.5, auf=[('B-3', .5, 'Der')]), 'schaukel')
