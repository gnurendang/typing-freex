/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Curated 13-Language Pedagogical Drill Corpus for Learning Mode.
 * Covers every Latin-script natural language exposed in the Learning Mode language selector:
 * en, id, spanish, french, german, italian, portuguese, dutch, japanese_romaji, polish, turkish, vietnamese, afrikaans.
 * Pure headless data module — zero Svelte, DOM, or IPC dependencies.
 */

import { normalizeCurriculumLanguageCode } from './learning-language';

export interface LanguagePedagogicalCorpus {
  readonly code: string;
  readonly homeRowWords: readonly string[];
  readonly homeTopRowWords: readonly string[];
  readonly fullAlphaWords: readonly string[];
  readonly capitalizedPhrases: readonly string[];
  readonly punctuatedSentences: readonly string[];
  readonly numericSentences: readonly string[];
  readonly endurancePassages: readonly string[];
}

const CORPUS_BY_CODE: Readonly<Record<string, LanguagePedagogicalCorpus>> = {
  en: {
    code: 'en',
    homeRowWords: [
      'sad', 'lad', 'dad', 'add', 'all', 'fall', 'hall', 'half', 'ask', 'flask',
      'salad', 'glass', 'shall', 'flag', 'glad', 'dash', 'flash', 'gash', 'lash',
      'hash', 'slash', 'salsa', 'alfalfa', 'alas', 'slag', 'jag', 'lag', 'had',
    ],
    homeTopRowWords: [
      'read', 'write', 'quiet', 'power', 'type', 'letter', 'right', 'light',
      'paper', 'water', 'table', 'early', 'earth', 'heart', 'great', 'start',
      'world', 'pilot', 'story', 'field', 'fruit', 'pride', 'quite', 'route',
      'trail', 'spark', 'plate', 'steel', 'shore', 'daily', 'treat', 'first',
    ],
    fullAlphaWords: [
      'balance', 'rhythm', 'muscle', 'memory', 'carbon', 'branch', 'anchor',
      'syntax', 'quartz', 'velvet', 'meadow', 'silver', 'harbor', 'stream',
      'bright', 'beacon', 'custom', 'dynamic', 'zenith', 'motion', 'fluent',
      'signal', 'vector', 'bridge', 'mirror', 'garden', 'voyage', 'candle',
      'summit', 'timber', 'planet', 'window', 'orange', 'purple', 'winter',
    ],
    capitalizedPhrases: [
      'London Bridge', 'New York', 'Tokyo Station', 'Pacific Ocean',
      'Monday Morning', 'Friday Night', 'Mount Everest', 'Atlantic Coast',
      'Alpine Valley', 'Central Park', 'Greenwich Time', 'Silicon Valley',
    ],
    punctuatedSentences: [
      'Good posture, steady breathing, and relaxed shoulders keep your fingers nimble.',
      'Why rush a drill when clean rhythm builds lasting speed?',
      'Keep your eyes on the screen; trust your muscle memory for every reach!',
      'Short, focused sessions each day outperform long, rushed marathons.',
      'Accuracy comes first: speed follows naturally once every key feels effortless.',
    ],
    numericSentences: [
      'Practice 15 minutes at 08:30 every morning for 30 days.',
      'Record 45 WPM with 97% accuracy across 12 lessons in Chapter 7.',
      'Reach 100% focus over 250 keystrokes on Track 4 and Gate 9.',
      'Check items 18, 24, 36, and 59 before closing Session 2026.',
    ],
    endurancePassages: [
      'Consistent touch typing turns conscious key hunting into effortless thought-to-text flow. When every finger returns to its home anchor without tension, your hands glide smoothly across rows and punctuation.',
      'Real speed emerges from calm precision rather than frantic bursts. Keep a steady tempo between words, breathe evenly, and let accurate rhythm carry you through longer passages.',
    ],
  },

  id: {
    code: 'id',
    homeRowWords: [
      'ada', 'adalah', 'jala', 'jasa', 'kalah', 'salah', 'asal', 'hal', 'kasa',
      'lada', 'gajah', 'sah', 'lala', 'ajak', 'saja', 'alas', 'kaka', 'jaka',
      'haka', 'laga', 'dada', 'gala', 'asah', 'kas', 'jas', 'las', 'das',
    ],
    homeTopRowWords: [
      'kata', 'jari', 'tulis', 'garis', 'hati', 'pagi', 'hari', 'lari', 'peta',
      'roda', 'rata', 'tali', 'kiri', 'atas', 'api', 'air', 'kopi', 'roti',
      'layar', 'paket', 'tutup', 'putar', 'kertas', 'tugas', 'cepat', 'tepat',
      'karya', 'suara', 'ruang', 'pintu', 'waktu', 'pulau',
    ],
    fullAlphaWords: [
      'belajar', 'mengetik', 'latihan', 'komputer', 'jaringan', 'kualitas',
      'konsisten', 'kecepatan', 'ketepatan', 'bintang', 'cahaya', 'pemandu',
      'semangat', 'langkah', 'berhasil', 'gerakan', 'tenang', 'nyaman',
      'mahir', 'cerdas', 'lancar', 'irama', 'malam', 'siang', 'hujan',
      'angin', 'gunung', 'lautan', 'lembah', 'sumber', 'bahasa', 'aksara',
    ],
    capitalizedPhrases: [
      'Jakarta Pusat', 'Bandung Selatan', 'Pulau Bali', 'Gunung Bromo',
      'Hari Senin', 'Pagi Cerah', 'Danau Toba', 'Selat Sunda',
      'Nusantara Raya', 'Samudra Hindia', 'Kota Yogyakarta', 'Puncak Jaya',
    ],
    punctuatedSentences: [
      'Jaga postur duduk tegak, bahu rileks, dan pergelangan tangan sejajar.',
      'Mengapa harus terburu-buru jika ritme yang rapi justru mempercepat ketikan?',
      'Tatap layar dengan tenang; biarkan memori otot menemukan setiap tombol!',
      'Latihan singkat selama sepuluh menit setiap hari jauh lebih efektif.',
      'Ketepatan adalah fondasi utama: kecepatan akan menyusul secara alami.',
    ],
    numericSentences: [
      'Berlatih 15 menit pada pukul 07:30 setiap pagi selama 30 hari.',
      'Target bab ini adalah 45 WPM dengan akurasi 97% pada 12 pelajaran.',
      'Catat skor 100% pada 250 ketukan di Jalur 4 dan Gerbang 9.',
      'Periksa nomor 18, 24, 36, dan 59 sebelum mengakhiri Sesi 2026.',
    ],
    endurancePassages: [
      'Keterampilan mengetik sepuluh jari mengubah proses mencari huruf menjadi aliran pikiran yang langsung hadir di layar. Ketika setiap jari kembali ke baris awal tanpa ketegangan, tangan bergerak ringan melintasi seluruh papan ketik.',
      'Kecepatan tinggi lahir dari ketenangan dan akurasi yang konsisten, bukan dari pukulan tombol yang tergesa-gesa. Pertahankan tempo yang rata antar kata dan biarkan irama jari bekerja alami.',
    ],
  },

  spanish: {
    code: 'spanish',
    homeRowWords: [
      'ala', 'alas', 'sal', 'sala', 'salas', 'las', 'la', 'da', 'das', 'dada',
      'hada', 'hadas', 'gala', 'galas', 'saga', 'sagas', 'laga', 'asa', 'asas',
      'falsa', 'falsas', 'jalea', 'jaleas', 'hallas', 'alga', 'algas', 'asada',
    ],
    homeTopRowWords: [
      'casa', 'solo', 'todo', 'agua', 'aire', 'hora', 'lado', 'paso', 'peso',
      'piso', 'rosa', 'ruta', 'tarde', 'fuerte', 'puerta', 'suerte', 'tierra',
      'piedra', 'fiesta', 'letra', 'lista', 'vista', 'gusto', 'justo', 'puesto',
      'plaza', 'fruta', 'plata', 'arte', 'parte', 'norte', 'oeste',
    ],
    fullAlphaWords: [
      'teclado', 'escribir', 'dedos', 'ritmo', 'camino', 'tiempo', 'mundo',
      'palabra', 'campo', 'bosque', 'ciudad', 'ventana', 'maestro', 'escuela',
      'estrella', 'sonido', 'blanco', 'negro', 'verde', 'azul', 'numero',
      'ejemplo', 'trabajo', 'fuerza', 'calma', 'mente', 'mano', 'brazo',
      'noche', 'dia', 'libro', 'hoja', 'puente', 'barco', 'viento',
    ],
    capitalizedPhrases: [
      'Madrid Centro', 'Costa Brava', 'Buenos Aires', 'Sierra Nevada',
      'Lunes Temprano', 'Viernes Tarde', 'Rio Amazonas', 'Mar Caribe',
      'Plaza Mayor', 'Valle Verde', 'Monte Blanco', 'Puerto Seguro',
    ],
    punctuatedSentences: [
      'Mantener una buena postura, respirar hondo y relajar los hombros ayuda mucho.',
      'Por que correr sin control cuando la precision construye verdadera velocidad?',
      'Mira siempre la pantalla; confia en la memoria de tus dedos en cada tecla!',
      'Diez minutos de practica diaria superan una hora sin concentracion.',
      'Primero llega la exactitud: luego la fluidez crece de forma natural.',
    ],
    numericSentences: [
      'Practica 15 minutos a las 08:30 cada manana durante 30 dias.',
      'Alcanza 45 WPM con 97% de precision en 12 lecciones del Nivel 7.',
      'Completa 250 pulsaciones limpias en la Pista 4 y la Puerta 9.',
      'Revisa los codigos 18, 24, 36 y 59 antes de cerrar la Sesion 2026.',
    ],
    endurancePassages: [
      'Escribir al tacto convierte cada idea en texto continuo sin bajar la vista al teclado. Cuando cada dedo regresa a su tecla guia con suavidad, el movimiento fluye por todas las filas sin fatiga.',
      'La velocidad duradera nace del equilibrio entre calma y constancia. Mantiene un pulso uniforme entre palabras y deja que la exactitud guie tu ritmo en textos largos.',
    ],
  },

  french: {
    code: 'french',
    homeRowWords: [
      'la', 'las', 'sa', 'sal', 'sala', 'salsa', 'gala', 'galas', 'da', 'dada',
      'fada', 'hag', 'hal', 'hala', 'kasha', 'laksa', 'alfa', 'saga', 'sagas',
      'flash', 'glass', 'shall', 'ask', 'lad', 'sad', 'had', 'jag',
    ],
    homeTopRowWords: [
      'jour', 'tout', 'pour', 'elle', 'fait', 'dire', 'voir', 'lire', 'aire',
      'porte', 'forte', 'route', 'suite', 'juste', 'liste', 'piste', 'table',
      'terre', 'fleur', 'heure', 'livre', 'paris', 'style', 'titre', 'place',
      'force', 'etude', 'regle', 'reste', 'sorte', 'ligne', 'pluie',
    ],
    fullAlphaWords: [
      'clavier', 'ecrire', 'doigts', 'rythme', 'temps', 'monde', 'maison',
      'jardin', 'soleil', 'matin', 'lumiere', 'chemin', 'travail', 'exemple',
      'vitesse', 'calme', 'nature', 'espace', 'nuage', 'riviere', 'montagne',
      'branche', 'feuille', 'fenetre', 'musique', 'parole', 'silence', 'nombre',
      'lettre', 'phrase', 'voyage', 'horizon', 'source', 'avenir', 'savoir',
    ],
    capitalizedPhrases: [
      'Paris Centre', 'Lyon Nord', 'Mont Blanc', 'Ocean Atlantique',
      'Lundi Matin', 'Vendredi Soir', 'Seine Calme', 'Vallee Claire',
      'Place Royale', 'Tour Eiffel', 'Côte Azur', 'Port Breton',
    ],
    punctuatedSentences: [
      'Une posture droite, des epaules detendues et un souffle calme guident vos doigts.',
      'Pourquoi se presser quand un rythme regulier batit une vraie rapidite?',
      'Gardez les yeux sur l ecran; faites confiance a votre memoire gestuelle!',
      'Dix minutes chaque jour valent mieux qu une longue seance fatiguee.',
      'La precision ouvre la voie: la vitesse suit naturellement sans effort.',
    ],
    numericSentences: [
      'Pratiquez 15 minutes a 08:30 chaque matin pendant 30 jours.',
      'Visez 45 MPM avec 97% de precision sur 12 lecons du Chapitre 7.',
      'Reussissez 250 frappes nettes sur la Voie 4 et la Porte 9.',
      'Verifiez les lots 18, 24, 36 et 59 avant la fin de la Session 2026.',
    ],
    endurancePassages: [
      'La dactylographie fluide transforme chaque pensee en texte clair sans jamais quitter l ecran des yeux. Lorsque chaque doigt revient naturellement sur la rangee de base, la frappe devient legere.',
      'La vraie rapidite vient de la regularite plutot que de la precipitation. Gardez une cadence stable d un mot a l autre et laissez la precision soutenir votre endurance.',
    ],
  },

  german: {
    code: 'german',
    homeRowWords: [
      'da', 'das', 'saal', 'aal', 'aale', 'fall', 'falls', 'hall', 'halls',
      'glas', 'hals', 'kahl', 'ahl', 'alga', 'gala', 'saga', 'lad', 'fad',
      'fade', 'jagd', 'lag', 'las', 'aals', 'dahl', 'kalif', 'alfa',
    ],
    homeTopRowWords: [
      'haus', 'wort', 'zeit', 'jahr', 'tag', 'welt', 'luft', 'ruhe', 'teil',
      'weit', 'laut', 'hart', 'klar', 'stark', 'kraft', 'platz', 'stadt',
      'reise', 'leise', 'weise', 'seite', 'feder', 'tiefe', 'preis', 'gleis',
      'stahl', 'traum', 'geist', 'pfad', 'tisch', 'licht', 'brief',
    ],
    fullAlphaWords: [
      'tastatur', 'schreiben', 'finger', 'tempo', 'übung', 'lernen', 'arbeit',
      'beispiel', 'sprache', 'stimme', 'gedanke', 'morgen', 'abend', 'nacht',
      'wasser', 'feuer', 'erde', 'himmel', 'baum', 'wald', 'berg', 'fluss',
      'brücke', 'straße', 'fenster', 'buch', 'schrift', 'kraft', 'ruhe',
      'klang', 'stern', 'monat', 'woche', 'stunde', 'nummer',
    ],
    capitalizedPhrases: [
      'Berlin Mitte', 'Hamburg Hafen', 'München Süd', 'Rhein Tal',
      'Montag Morgen', 'Freitag Abend', 'Alpen Pass', 'Nordsee Küste',
      'Schwarzwald Weg', 'Elbe Brücke', 'Donau Strom', 'Köln Dom',
    ],
    punctuatedSentences: [
      'Eine aufrechte Haltung, lockere Schultern und ruhige Finger sichern den Erfolg.',
      'Warum hastig tippen, wenn ein sauberer Rhythmus echte Geschwindigkeit bringt?',
      'Halte den Blick auf dem Bildschirm; vertraue dem Muskelgedächtnis deiner Hände!',
      'Zehn konzentrierte Minuten am Tag schlagen jede überstürzte Sitzung.',
      'Genauigkeit steht an erster Stelle: Das Tempo wächst danach ganz von allein.',
    ],
    numericSentences: [
      'Übe 15 Minuten um 08:30 Uhr jeden Morgen für 30 Tage.',
      'Erreiche 45 WPM mit 97% Genauigkeit in 12 Lektionen aus Kapitel 7.',
      'Schaffe 250 saubere Anschläge auf Bahn 4 und Tor 9.',
      'Prüfe die Nummern 18, 24, 36 und 59 vor dem Ende von Sitzung 2026.',
    ],
    endurancePassages: [
      'Sicheres Blindschreiben verwandelt das Suchen einzelner Tasten in einen mühelosen Gedankenfluss. Sobald jeder Finger ruhig auf die Grundreihe zurückkehrt, gleiten die Hände sicher über alle Reihen.',
      'Echte Schnelligkeit entsteht aus gleichmäßigem Takt statt aus nervösen Sprüngen. Bewahre einen ruhigen Fluss zwischen den Wörtern und lass Präzision deine Ausdauer tragen.',
    ],
  },

  italian: {
    code: 'italian',
    homeRowWords: [
      'la', 'da', 'sa', 'ala', 'sala', 'gala', 'saga', 'fala', 'laga',
      'alla', 'dalla', 'salsa', 'alfa', 'falsa', 'giada', 'scala', 'calda',
      'salda', 'galla', 'lagga', 'dash', 'las', 'das', 'sad', 'lad',
    ],
    homeTopRowWords: [
      'casa', 'solo', 'tutto', 'arte', 'parte', 'porta', 'forte', 'sorte',
      'terra', 'aria', 'acqua', 'ora', 'lato', 'passo', 'peso', 'rosa',
      'lista', 'vista', 'pista', 'festa', 'testa', 'questo', 'quello', 'stile',
      'filo', 'giro', 'tiro', 'paro', 'raro', 'sapore', 'valore', 'colore',
    ],
    fullAlphaWords: [
      'tastiera', 'scrivere', 'dita', 'ritmo', 'tempo', 'mondo', 'parola',
      'campo', 'bosco', 'strada', 'finestra', 'maestro', 'scuola', 'stella',
      'suono', 'bianco', 'nero', 'verde', 'blu', 'numero', 'esempio',
      'lavoro', 'forza', 'calma', 'mente', 'mano', 'notte', 'giorno',
      'libro', 'foglio', 'ponte', 'nave', 'vento', 'mare', 'sole',
    ],
    capitalizedPhrases: [
      'Roma Centro', 'Milano Nord', 'Firenze Arte', 'Venezia Porto',
      'Lunedi Mattina', 'Venerdi Sera', 'Monte Bianco', 'Mar Tirreno',
      'Valle Verde', 'Piazza Grande', 'Lago Maggiore', 'Torino Sud',
    ],
    punctuatedSentences: [
      'Una postura dritta, spalle rilassate e respiro calmo guidano le tue dita.',
      'Perche avere fretta quando un ritmo pulito costruisce vera velocita?',
      'Tieni gli occhi sullo schermo; fidati della memoria delle tue mani!',
      'Dieci minuti di pratica ogni giorno valgono piu di una corsa stanca.',
      'La precisione viene prima: la velocita cresce subito dopo con naturalezza.',
    ],
    numericSentences: [
      'Esercitati 15 minuti alle 08:30 ogni mattina per 30 giorni.',
      'Raggiungi 45 WPM con 97% di precisione in 12 lezioni del Capitolo 7.',
      'Completa 250 battute pulite sulla Corsia 4 e sulla Porta 9.',
      'Controlla i codici 18, 24, 36 e 59 prima di chiudere la Sessione 2026.',
    ],
    endurancePassages: [
      'Scrivere alla cieca trasforma ogni pensiero in testo fluido senza mai abbassare lo sguardo sulla tastiera. Quando ogni dito torna con calma sulla riga base, il movimento scorre leggero.',
      'La vera rapidita nasce dalla regolarita e non dagli strappi improvvisi. Mantieni un passo costante tra le parole e lascia che la precisione sostenga la tua resistenza.',
    ],
  },

  portuguese: {
    code: 'portuguese',
    homeRowWords: [
      'la', 'da', 'sa', 'ala', 'sala', 'fala', 'gala', 'saga', 'salsa',
      'falha', 'salada', 'alfa', 'falsa', 'cada', 'nada', 'lago', 'fada',
      'lada', 'gasa', 'jala', 'kasa', 'das', 'las', 'sad', 'lad',
    ],
    homeTopRowWords: [
      'casa', 'tudo', 'agua', 'arte', 'parte', 'porta', 'forte', 'sorte',
      'terra', 'lado', 'passo', 'peso', 'rosa', 'lista', 'vista', 'pista',
      'festa', 'letra', 'regra', 'estilo', 'ritmo', 'fio', 'giro', 'tiro',
      'prato', 'folha', 'pedra', 'ponte', 'norte', 'oeste', 'fruta', 'valor',
    ],
    fullAlphaWords: [
      'teclado', 'escrever', 'dedos', 'ritmo', 'tempo', 'mundo', 'palavra',
      'campo', 'floresta', 'cidade', 'janela', 'mestre', 'escola', 'estrela',
      'som', 'branco', 'preto', 'verde', 'azul', 'numero', 'exemplo',
      'trabalho', 'forca', 'calma', 'mente', 'mao', 'noite', 'dia',
      'livro', 'folha', 'ponte', 'navio', 'vento', 'mar', 'sol',
    ],
    capitalizedPhrases: [
      'Lisboa Centro', 'Porto Norte', 'Rio Verde', 'Serra Clara',
      'Segunda Manha', 'Sexta Noite', 'Oceano Sul', 'Vale Aberto',
      'Praca Maior', 'Monte Azul', 'Ilha Bela', 'Costa Dourada',
    ],
    punctuatedSentences: [
      'Manter boa postura, ombros soltos e respiracao calma protege os dedos.',
      'Por que correr sem rumo quando um ritmo limpo gera velocidade real?',
      'Mantenha os olhos na tela; confie na memoria muscular das suas maos!',
      'Dez minutos focados por dia superam horas de treino apressado.',
      'A precisao vem primeiro: a agilidade surge naturalmente em seguida.',
    ],
    numericSentences: [
      'Pratique 15 minutos as 08:30 todas as manhas durante 30 dias.',
      'Alcance 45 WPM com 97% de precisao nas 12 licoes do Capitulo 7.',
      'Complete 250 toques limpos na Faixa 4 e no Portao 9.',
      'Confira os itens 18, 24, 36 e 59 antes de fechar a Sessao 2026.',
    ],
    endurancePassages: [
      'Digitar sem olhar transforma ideias em frases continuas com leveza e foco. Quando cada dedo retorna a tecla guia sem tensao, as maos deslizam por todas as fileiras do teclado.',
      'A verdadeira velocidade nasce da cadencia estavel e nao de impulsos nervosos. Mantenha um ritmo uniforme entre as palavras e deixe a exatidao guiar seu progresso.',
    ],
  },

  dutch: {
    code: 'dutch',
    homeRowWords: [
      'dag', 'daag', 'glas', 'glad', 'slag', 'slang', 'half', 'hal', 'kas',
      'kaas', 'las', 'laag', 'saai', 'jacht', 'flag', 'alfa', 'salsa',
      'daal', 'haal', 'gaas', 'jas', 'dal', 'kalm', 'sad', 'lad',
    ],
    homeTopRowWords: [
      'huis', 'woord', 'tijd', 'jaar', 'wereld', 'lucht', 'rust', 'deel',
      'wijd', 'luid', 'hard', 'klaar', 'sterk', 'kracht', 'plaats', 'stad',
      'reis', 'stil', 'wijs', 'zijde', 'veer', 'diep', 'prijs', 'spoor',
      'staal', 'droom', 'geest', 'pad', 'tafel', 'licht', 'brief', 'water',
    ],
    fullAlphaWords: [
      'toetsenbord', 'schrijven', 'vinger', 'tempo', 'oefening', 'leren',
      'werk', 'voorbeeld', 'taal', 'stem', 'gedachte', 'morgen', 'avond',
      'nacht', 'water', 'vuur', 'aarde', 'hemel', 'boom', 'bos', 'berg',
      'rivier', 'brug', 'straat', 'raam', 'boek', 'schrift', 'rust',
      'klank', 'ster', 'maand', 'week', 'uur', 'nummer', 'zomer',
    ],
    capitalizedPhrases: [
      'Amsterdam Zuid', 'Rotterdam Haven', 'Utrecht Centrum', 'Maas Brug',
      'Maandag Ochtend', 'Vrijdag Avond', 'Noordzee Kust', 'Veluwe Bos',
      'Grote Markt', 'Kleine Poort', 'Nieuwe Gracht', 'Oude Toren',
    ],
    punctuatedSentences: [
      'Een rechte houding, losse schouders en rustige adem houden je vingers snel.',
      'Waarom haasten als een strak ritme vanzelf echte snelheid opbouwt?',
      'Houd je ogen op het scherm; vertrouw op het spiergeheugen van je handen!',
      'Tien minuten gerichte oefening per dag werkt beter dan lange marathons.',
      'Nauwkeurigheid staat voorop: snelheid volgt vanzelf zonder moeite.',
    ],
    numericSentences: [
      'Oefen 15 minuten om 08:30 elke ochtend gedurende 30 dagen.',
      'Haal 45 WPM met 97% precisie in 12 lessen van Hoofdstuk 7.',
      'Voltooi 250 zuivere aanslagen op Spoor 4 en Poort 9.',
      'Controleer nummers 18, 24, 36 en 59 voor het sluiten van Sessie 2026.',
    ],
    endurancePassages: [
      'Blind typen verandert het zoeken naar toetsen in een vloeiende stroom van gedachten. Zodra elke vinger ontspannen terugkeert naar de basisrij, bewegen je handen soepel over het bord.',
      'Blijvende snelheid groeit uit een kalm en gelijkmatig tempo. Houd een vast ritme tussen woorden en laat nauwkeurigheid je door langere teksten dragen.',
    ],
  },

  japanese_romaji: {
    code: 'japanese_romaji',
    homeRowWords: [
      'aka', 'asa', 'kasa', 'saka', 'haka', 'hada', 'fuda', 'sada', 'jaja',
      'kaka', 'lala', 'da', 'ka', 'sa', 'ha', 'ja', 'aka', 'asha', 'kasha',
      'fuku', 'saki', 'haji', 'kaji', 'dashi', 'hashi', 'sashi', 'kashi',
    ],
    homeTopRowWords: [
      'sora', 'kaze', 'yuki', 'hosi', 'koto', 'toki', 'iro', 'oto', 'uta',
      'kiri', 'tori', 'fuyu', 'haru', 'aki', 'yori', 'shiro', 'kuro',
      'tetsu', 'yoi', 'tsuki', 'koe', 'te', 'ashi', 'kata', 'ude',
      'yume', 'kibou', 'hikari', 'kokoro', 'arashi', 'hayai', 'tada',
    ],
    fullAlphaWords: [
      'nihongo', 'kotoba', 'moji', 'renshuu', 'hayasa', 'seikaku', 'yubi',
      'tebiki', 'shizen', 'mirai', 'sekai', 'machigai', 'jikan', 'mainichi',
      'kibou', 'chikara', 'nagare', 'rizumu', 'shizuka', 'akarui', 'kirei',
      'manabu', 'tsuzuku', 'susumu', 'michi', 'hashi', 'mori', 'yama',
      'kawa', 'umi', 'minato', 'sakura', 'momiji', 'tsubasa', 'hibiki',
    ],
    capitalizedPhrases: [
      'Tokyo Eki', 'Kyoto Machi', 'Fuji San', 'Osaka Minato',
      'Getsuyou Asa', 'Kinyou Yoru', 'Sakura Michi', 'Shinkansen Line',
      'Nihon Kai', 'Hakone Yama', 'Kamo Gawa', 'Nara Koen',
    ],
    punctuatedSentences: [
      'Shisei wo tadashiku tamochi, kata no chikara wo nuite yubi wo ugokashimasu.',
      'Naze aseru hitsuyou ga aru no deshou ka? Seikaku na rizumu ga hayasa wo tsukurimasu.',
      'Gamen dake wo mite, home position no kankaku wo shinjite kudasai!',
      'Mainichi juppun no shuuchuu renshuu ga nagai jikan yori kouka ga arimasu.',
      'Mazu wa seikakusa ga daiichi: supiido wa shizen ni ato kara tsuite kimasu.',
    ],
    numericSentences: [
      'Maiasa 08:30 ni 15 fun kan no renshuu wo 30 nichi tsuzukemasu.',
      'Dai 7 shou no 12 ressun de 45 WPM to 97% no seikakusa wo mezashimasu.',
      'Kousu 4 to Geeto 9 de 250 kai no kirei na taipu wo tassei shimasu.',
      'Sesshon 2026 wo oeru mae ni 18, 24, 36, 59 ban wo kakunin shimasu.',
    ],
    endurancePassages: [
      'Tatchi taiping wa kiiboedo wo sagasu jikan wo nakushi, kangae wo sono mama moji ni kaemasu. Subete no yubi ga kihon no ichi ni shizen ni modoru to, te wa karoyaka ni ugokimasu.',
      'Hontou no hayasa wa awateru koto kara de wa naku, ochitsuita kakujitsu na tenpo kara umaremasu. Kotoba to kotoba no ma wo taira ni tamochi, nagai bunshou mo raku ni uchimashou.',
    ],
  },

  polish: {
    code: 'polish',
    homeRowWords: [
      'ala', 'las', 'sala', 'fala', 'lala', 'gala', 'hala', 'kasa', 'salsa',
      'has', 'das', 'sad', 'lad', 'jak', 'hak', 'lak', 'dal', 'kal',
      'alfa', 'saga', 'flaga', 'skala', 'klasa', 'gada', 'jada', 'slad',
    ],
    homeTopRowWords: [
      'dom', 'rok', 'czas', 'slowo', 'woda', 'powietrze', 'ziemia', 'ogien',
      'droga', 'strona', 'miasto', 'praca', 'gwiazda', 'swiatlo', 'karta',
      'lista', 'pismo', 'pole', 'las', 'ptak', 'ryba', 'kawa', 'herbata',
      'spokoj', 'sila', 'duch', 'obraz', 'dzwiek', 'glos', 'krok', 'slad',
    ],
    fullAlphaWords: [
      'klawiatura', 'pisanie', 'palce', 'rytm', 'tempo', 'nauka', 'cwiczenie',
      'przyklad', 'zdanie', 'litera', 'ksiazka', 'okno', 'drzewo', 'rzeka',
      'gora', 'morze', 'niebo', 'chmura', 'wiatr', 'slonce', 'ksiezyc',
      'noc', 'dzien', 'rano', 'wieczor', 'chwila', 'pamiec', 'ruch',
      'spokoj', 'energia', 'cel', 'sukces', 'droga', 'most', 'port',
    ],
    capitalizedPhrases: [
      'Warszawa Centrum', 'Krakow Rynek', 'Gdansk Port', 'Tatry Szczyt',
      'Poniedzialek Rano', 'Piatek Wieczor', 'Wisla Rzeka', 'Baltyk Brzeg',
      'Zielona Dolina', 'Stary Zamek', 'Nowy Most', 'Bialy Orzel',
    ],
    punctuatedSentences: [
      'Prosta postawa, luzne ramiona i spokojny oddech ulatwiaja szybkie pisanie.',
      'Po co sie spieszyc, skoro czysty rytm buduje prawdziwa predkosc?',
      'Patrz na ekran i zaufaj pamieci miesniowej swoich palcow!',
      'Dziesiec minut skupienia kazdego dnia daje lepsze wyniki niz pospiech.',
      'Najpierw liczy sie dokladnosc: szybkosc przyjdzie naturalnie po niej.',
    ],
    numericSentences: [
      'Cwicz 15 minut o 08:30 kazdego ranka przez 30 dni.',
      'Osiagnij 45 WPM z 97% dokladnosci w 12 lekcjach Rozdzialu 7.',
      'Wykonaj 250 czystych uderzen na Torze 4 i Bramie 9.',
      'Sprawdz pozycje 18, 24, 36 oraz 59 przed zamknieciem Sesji 2026.',
    ],
    endurancePassages: [
      'Bezwzrokowe pisanie zamienia szukanie klawiszy w plynny strumien mysli na ekranie. Gdy kazdy palec wraca swobodnie do rzedu bazowego, dlonie poruszaja sie lekko i bez wysilku.',
      'Trwala szybkosc rodzi sie z rownego tempa, a nie z nerwowych zrywow. Utrzymuj spokojny odstep miedzy slowami i pozwol dokladnosci prowadzic dluzszy tekst.',
    ],
  },

  turkish: {
    code: 'turkish',
    homeRowWords: [
      'al', 'el', 'da', 'das', 'kas', 'las', 'sal', 'fal', 'hal', 'kal',
      'dal', 'sak', 'lak', 'ak', 'ala', 'saka', 'kasa', 'lala', 'gala',
      'alfa', 'hada', 'saga', 'salsa', 'slang', 'flaga', 'kafa', 'safa',
    ],
    homeTopRowWords: [
      'yaz', 'yazi', 'tus', 'harf', 'kelime', 'satir', 'ekran', 'hiz',
      'guzel', 'dogru', 'rahat', 'kolay', 'temiz', 'guclu', 'parlak', 'yol',
      'su', 'hava', 'ates', 'toprak', 'gunes', 'ay', 'yildiz', 'deniz',
      'dag', 'orman', 'kus', 'ses', 'renk', 'saat', 'gun', 'yil',
    ],
    fullAlphaWords: [
      'klavye', 'yazmak', 'parmak', 'ritim', 'tempo', 'egitim', 'calisma',
      'ornek', 'cumle', 'kitap', 'pencere', 'agac', 'nehir', 'bulut',
      'ruzgar', 'sabah', 'aksam', 'gece', 'zaman', 'hafiza', 'hareket',
      'denge', 'odak', 'hedef', 'basari', 'kopru', 'liman', 'bahce',
      'sehir', 'ulke', 'bilgi', 'duzen', 'sessiz', 'canli', 'berrak',
    ],
    capitalizedPhrases: [
      'Istanbul Merkez', 'Ankara Kuzey', 'Izmir Liman', 'Kapadokya Vadi',
      'Pazartesi Sabah', 'Cuma Aksam', 'Karadeniz Kiyisi', 'Toros Dagi',
      'Marmara Denizi', 'Bogaz Koprusu', 'Yesil Park', 'Gunes Meydani',
    ],
    punctuatedSentences: [
      'Dik bir durus, gevsek omuzlar ve sakin nefes parmaklarini hizli tutar.',
      'Temiz bir ritim gercek hizi kurarken neden acele edesin ki?',
      'Gozlerini ekranda tut; her tus icin kas hafizana guven!',
      'Her gun on dakika odakli pratik, yorgun uzun calismalardan ustundur.',
      'Once dogruluk gelir: hiz onun ardindan kendiliginden buyur.',
    ],
    numericSentences: [
      '30 gun boyunca her sabah 08:30 saatinde 15 dakika pratik yap.',
      'Bolum 7 icindeki 12 derste 97% dogruluk ile 45 WPM hiza ulas.',
      'Hat 4 ve Kapi 9 uzerinde 250 temiz vurus tamamla.',
      'Oturum 2026 kapanmadan once 18, 24, 36 ve 59 numaralarini kontrol et.',
    ],
    endurancePassages: [
      'On parmak yazma becerisi tus arama zahmetini bitirir ve dusunceleri ekrana dogrudan aktarir. Her parmak temel siraya gerginlik olmadan dondugunde eller klavyede akici kayar.',
      'Kalici hiz telastan degil dengeli ve sakin bir tempodan dogar. Kelimeler arasinda esit bir ritim koru ve uzun metinlerde dogrulugun seni tasimasina izin ver.',
    ],
  },

  vietnamese: {
    code: 'vietnamese',
    homeRowWords: [
      'la', 'da', 'sa', 'ha', 'ga', 'ka', 'ja', 'fal', 'sal', 'dal',
      'hal', 'lad', 'sad', 'had', 'dad', 'alas', 'gala', 'saga', 'salsa',
      'alfa', 'flak', 'glas', 'dash', 'flash', 'lash', 'hash', 'cask',
    ],
    homeTopRowWords: [
      'tay', 'chu', 'go', 'phim', 'hang', 'chinh', 'xac', 'nhanh', 'nhe',
      'de', 'kho', 'tot', 'dep', 'sang', 'toi', 'ngay', 'dem', 'nuoc',
      'gio', 'lua', 'dat', 'troi', 'sao', 'trang', 'bien', 'nui',
      'song', 'cay', 'la', 'hoa', 'qua', 'duong', 'nha', 'cua',
    ],
    fullAlphaWords: [
      'banphim', 'luyentap', 'tocdo', 'chinhxac', 'ngontay', 'nhipdieu',
      'thoigian', 'kynang', 'kinhnghiem', 'taptin', 'manhinh', 'amthanh',
      'vanban', 'doanvan', 'tukhoa', 'buoisang', 'buoichieu', 'buoitoi',
      'muaxuan', 'muaha', 'muathu', 'muadong', 'bautroi', 'conduong',
      'dongsong', 'ngonnui', 'biencan', 'rungxanh', 'anhsang', 'binhyen',
    ],
    capitalizedPhrases: [
      'Ha Noi', 'Ho Chi Minh', 'Da Nang', 'Hue Co Do',
      'Thu Hai', 'Thu Sau', 'Song Hong', 'Bien Dong',
      'Vinh Ha Long', 'Nha Trang', 'Da Lat', 'Phu Quoc',
    ],
    punctuatedSentences: [
      'Giu tu the ngoi thang, vai tha long va nhip tho deu giup ngon tay linh hoat.',
      'Tai sao phai voi vang khi nhip go chuan xac se tao ra toc do ben vung?',
      'Hay nhin thang vao man hinh; tin tuong tri nho co bap cua ban!',
      'Muoi phut luyen tap tap trung moi ngay hieu qua hon ca gio voi va.',
      'Do chinh xac la nen tang: toc do se tu nhien tang len theo sau.',
    ],
    numericSentences: [
      'Luyen tap 15 phut luc 08:30 moi sang trong suot 30 ngay.',
      'Dat muc tieu 45 WPM voi do chinh xac 97% qua 12 bai cua Chuong 7.',
      'Hoan thanh 250 lan go chuan tren Duong 4 va Cong 9.',
      'Kiem tra ma so 18, 24, 36 va 59 truoc khi ket thuc Phien 2026.',
    ],
    endurancePassages: [
      'Ky nang go muoi ngon giup bien suy nghi thanh van ban lien mach ma khong can nhin xuong ban phim. Khi moi ngon tay quay ve hang phim co so mot cach nhe nhang, doi tay luot di em ai.',
      'Toc do thuc su den tu nhip dieu on dinh chu khong phai su voi va. Hay giu khoang cach deu giua cac tu va de su chinh xac dan dat ban qua nhung doan van dai.',
    ],
  },

  afrikaans: {
    code: 'afrikaans',
    homeRowWords: [
      'daar', 'saal', 'glas', 'glad', 'half', 'hal', 'kas', 'kaas', 'las',
      'laag', 'dag', 'jag', 'slag', 'val', 'vals', 'alfa', 'saga', 'gala',
      'salsa', 'alga', 'as', 'jas', 'dal', 'sad', 'lad', 'had',
    ],
    homeTopRowWords: [
      'huis', 'woord', 'tyd', 'jaar', 'dag', 'wereld', 'lug', 'rus', 'deel',
      'wyd', 'hard', 'klaar', 'sterk', 'krag', 'plek', 'stad', 'reis',
      'stil', 'wys', 'syde', 'veer', 'diep', 'prys', 'spoor', 'staal',
      'droom', 'gees', 'pad', 'tafel', 'lig', 'brief', 'water',
    ],
    fullAlphaWords: [
      'sleutelbord', 'skryf', 'vingers', 'ritme', 'tempo', 'oefening',
      'leer', 'werk', 'voorbeeld', 'taal', 'stem', 'gedagte', 'oggend',
      'aand', 'nag', 'water', 'vuur', 'aarde', 'hemel', 'boom', 'woud',
      'berg', 'rivier', 'brug', 'straat', 'venster', 'boek', 'skrif',
      'klank', 'ster', 'maand', 'week', 'uur', 'nommer', 'somer',
    ],
    capitalizedPhrases: [
      'Kaapstad Sentrum', 'Pretoria Noord', 'Tafelberg Pad', 'Kirstenbosch Tuin',
      'Maandag Oggend', 'Vrydag Aand', 'Oranje Rivier', 'Kaapse Kus',
      'Groen Vallei', 'Blou Berg', 'Groot Mark', 'Nuwe Brug',
    ],
    punctuatedSentences: [
      'n Regop postuur, ontspanne skouers en kalm asem hou jou vingers vinnig.',
      'Hoekom jaag as n netjiese ritme ware spoed bou?',
      'Hou jou oe op die skerm; vertrou die spiergeheue van jou hande!',
      'Tien minute gefokusde oefening elke dag werk beter as lang jaagtogte.',
      'Akkuraatheid kom eerste: spoed volg daarna heeltemal natuurlik.',
    ],
    numericSentences: [
      'Oefen 15 minute om 08:30 elke oggend vir 30 dae.',
      'Bereik 45 WPM met 97% akkuraatheid oor 12 lesse in Hoofstuk 7.',
      'Voltooi 250 skoon aanslae op Baan 4 en Hek 9.',
      'Gaan nommers 18, 24, 36 en 59 na voor Sessie 2026 sluit.',
    ],
    endurancePassages: [
      'Vlotte blindtik verander die soek na sleutels in n vloeiende stroom van gedagtes. Wanneer elke vinger sonder spanning na die tuisry terugkeer, beweeg jou hande glad oor al die rye.',
      'Ware spoed kom uit n kalm en gelyke pas eerder as haastige spronge. Behou n egalige ritme tussen woorde en laat presisie jou deur langer stukke dra.',
    ],
  },
};

const ALL_CORPUS_CODES = Object.freeze(Object.keys(CORPUS_BY_CODE));

export function getSupportedLearningCorpusCodes(): readonly string[] {
  return ALL_CORPUS_CODES;
}

export function getCuratedLanguageCorpus(langCode: string): LanguagePedagogicalCorpus {
  const norm = normalizeCurriculumLanguageCode(langCode);
  return CORPUS_BY_CODE[norm] ?? CORPUS_BY_CODE.en!;
}

