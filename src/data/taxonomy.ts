import type {
  BTechBranchId,
  CategoryDefinition,
  SubjectTrackId,
  TopicDefinition,
} from '../types/quiz.ts';

export const BUILTIN_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'games',
    title: 'Games',
    description: 'Free Fire (Online Game) + 50 Physical Games: Cricket, Chess, Football, Kabaddi, Athletics & more.',
    image: '/src/assets/images/cat_games_sports_1796965180434.jpg',
    accentColor: 'emerald',
  },
  {
    id: 'movies',
    title: 'Movies',
    description: '27 global cinema languages & 13 film genres from Telugu to Documentaries.',
    image: '/src/assets/images/cat_movies_cinema_1796965178508.jpg',
    accentColor: 'amber',
  },
  {
    id: 'general-knowledge',
    title: 'General Knowledge',
    description: '40 structured GK domains: History, ISRO, Science, AI, Banking, Constitution & Current Affairs.',
    image: '/src/assets/images/cat_general_knowledge_1796965179417.jpg',
    accentColor: 'sky',
  },
  {
    id: 'sports',
    title: 'Sports',
    description: 'Olympics & Athletics, Badminton & Tennis, and Kabaddi & Basketball championship challenges.',
    image: '/src/assets/images/cat_games_sports_1796965180434.jpg',
    accentColor: 'cyan',
  },
  {
    id: 'subject-knowledge',
    title: 'Subject Knowledge',
    description: 'School Classes 1–10, Intermediate 1st & 2nd Year, and B.Tech Engineering.',
    image: '/src/assets/images/cat_subjects_academics_1796965179544.jpg',
    accentColor: 'blue',
  },
];

// 51 Games Topics: ONLY 1 Online Game (Free Fire) + 50 Physical Games
export const GAMES_TOPICS: TopicDefinition[] = [
  // Online Game (Only Free Fire)
  { id: 'games:free-fire', category: 'games', group: 'online', title: 'Free Fire', subtitle: 'Characters, Bermuda & Kalahari maps, Clash Squad, weapons & abilities', targetCount: 15 },
  // 50 Physical Games
  { id: 'games:cricket', category: 'games', group: 'physical', title: 'Cricket', subtitle: 'Tests, ODIs, T20s, World Cups, batting/bowling records & ICC laws', targetCount: 100 },
  { id: 'games:chess', category: 'games', group: 'physical', title: 'Chess', subtitle: 'Board setup, openings, castling, grandmasters & championship rules', targetCount: 10 },
  { id: 'games:football', category: 'games', group: 'physical', title: 'Football', subtitle: 'FIFA World Cup, clubs, legends, offside tactics & Laws of the Game', targetCount: 100 },
  { id: 'games:volleyball', category: 'games', group: 'physical', title: 'Volleyball', subtitle: 'Rotations, libero rules, spike/block techniques & FIVB court specs', targetCount: 10 },
  { id: 'games:basketball', category: 'games', group: 'physical', title: 'Basketball', subtitle: '3-point arc, 24s shot clock, FIBA/NBA rules & court positions', targetCount: 10 },
  { id: 'games:badminton', category: 'games', group: 'physical', title: 'Badminton', subtitle: '21-point rally scoring, shuttlecocks, Thomas Cup & stroke craft', targetCount: 10 },
  { id: 'games:kabaddi', category: 'games', group: 'physical', title: 'Kabaddi', subtitle: 'Canting raids, bonus lines, All Out points & Pro Kabaddi tactics', targetCount: 10 },
  { id: 'games:kho-kho', category: 'games', group: 'physical', title: 'Kho-Kho', subtitle: 'Chasers, runners, pole-turn rules, lanes & Indian federation history', targetCount: 10 },
  { id: 'games:hockey', category: 'games', group: 'physical', title: 'Hockey', subtitle: 'Field hockey striking circle, penalty corners & Olympic legacy', targetCount: 10 },
  { id: 'games:tennis', category: 'games', group: 'physical', title: 'Tennis', subtitle: 'Grand Slams, deuce/love scoring, grass/clay courts & champions', targetCount: 10 },
  { id: 'games:table-tennis', category: 'games', group: 'physical', title: 'Table Tennis', subtitle: '11-point games, ITTF paddle rules, spin serves & Olympic legends', targetCount: 10 },
  { id: 'games:handball', category: 'games', group: 'physical', title: 'Handball', subtitle: '6m goal crease, 3-step dribbling rules & team handball scoring', targetCount: 10 },
  { id: 'games:throwball', category: 'games', group: 'physical', title: 'Throwball', subtitle: '7-player rotation, clean catches, one-hand throws & net fouls', targetCount: 10 },
  { id: 'games:rugby', category: 'games', group: 'physical', title: 'Rugby', subtitle: 'Tries, scrums, lineouts, Rugby Union vs League & World Cup lore', targetCount: 10 },
  { id: 'games:baseball', category: 'games', group: 'physical', title: 'Baseball', subtitle: 'Innings, diamond bases, strikeouts, home runs & MLB history', targetCount: 10 },
  { id: 'games:softball', category: 'games', group: 'physical', title: 'Softball', subtitle: 'Windmill underhand pitching, 7-inning rules & Olympic format', targetCount: 10 },
  { id: 'games:athletics', category: 'games', group: 'physical', title: 'Athletics', subtitle: 'Track sprints, relays, decathlon, heptathlon & Olympic milestones', targetCount: 10 },
  { id: 'games:swimming', category: 'games', group: 'physical', title: 'Swimming', subtitle: 'Four competitive strokes, 50m Olympic pools & world champions', targetCount: 10 },
  { id: 'games:boxing', category: 'games', group: 'physical', title: 'Boxing', subtitle: 'Weight classes, 3-minute rounds, hooks/jabs & Olympic greats', targetCount: 10 },
  { id: 'games:wrestling', category: 'games', group: 'physical', title: 'Wrestling', subtitle: 'Freestyle vs Greco-Roman pins, mat points & Indian medalists', targetCount: 10 },
  { id: 'games:archery', category: 'games', group: 'physical', title: 'Archery', subtitle: 'Recurve bows, 70m target rings, scoring & Olympic competition', targetCount: 10 },
  { id: 'games:shooting', category: 'games', group: 'physical', title: 'Shooting', subtitle: '10m Air Rifle, Pistol, Trap/Skeet & Olympic precision records', targetCount: 10 },
  { id: 'games:gymnastics', category: 'games', group: 'physical', title: 'Gymnastics', subtitle: 'Artistic apparatus, floor routines, vaulting & perfect 10 history', targetCount: 10 },
  { id: 'games:cycling', category: 'games', group: 'physical', title: 'Cycling', subtitle: 'Tour de France jerseys, velodrome keirin & road race tactics', targetCount: 10 },
  { id: 'games:skating', category: 'games', group: 'physical', title: 'Skating', subtitle: 'Speed skating ovals, figure jumps, roller speed & ice techniques', targetCount: 10 },
  { id: 'games:carrom', category: 'games', group: 'physical', title: 'Carrom', subtitle: 'Red Queen cover rules, striker fouls, pockets & board dimensions', targetCount: 10 },
  { id: 'games:ludo', category: 'games', group: 'physical', title: 'Ludo', subtitle: 'Pachisi heritage, 4-token home paths, dice bonuses & safe tiles', targetCount: 10 },
  { id: 'games:snooker', category: 'games', group: 'physical', title: 'Snooker', subtitle: '15 reds, color clearance values, 147 maximum break & Crucible', targetCount: 10 },
  { id: 'games:billiards', category: 'games', group: 'physical', title: 'Billiards', subtitle: 'English billiards 3-ball cannons, carom cushions & Pankaj Advani', targetCount: 10 },
  { id: 'games:golf', category: 'games', group: 'physical', title: 'Golf', subtitle: '18-hole par, birdies, eagles, four Majors & club selection', targetCount: 10 },
  { id: 'games:table-football', category: 'games', group: 'physical', title: 'Table Football', subtitle: 'Foosball 8-rod formations, ITSF spinning rules & snake shots', targetCount: 10 },
  { id: 'games:tug-of-war', category: 'games', group: 'physical', title: 'Tug of War', subtitle: '8-puller teams, 4-meter pull marks, TWIF rules & Olympic roots', targetCount: 10 },
  { id: 'games:high-jump', category: 'games', group: 'physical', title: 'High Jump', subtitle: 'Fosbury Flop technique, bar clearance rules & world records', targetCount: 10 },
  { id: 'games:long-jump', category: 'games', group: 'physical', title: 'Long Jump', subtitle: 'Takeoff board fouls, sand pit measurement & 8.95m world mark', targetCount: 10 },
  { id: 'games:javelin-throw', category: 'games', group: 'physical', title: 'Javelin Throw', subtitle: 'Sector angles, tip-first landings, Neeraj Chopra & 800g specs', targetCount: 10 },
  { id: 'games:discus-throw', category: 'games', group: 'physical', title: 'Discus Throw', subtitle: '2.5m throwing circle, cage safety, spin form & classic records', targetCount: 10 },
  { id: 'games:shot-put', category: 'games', group: 'physical', title: 'Shot Put', subtitle: '7.26 kg iron shot, glide vs rotational technique & stopboard rules', targetCount: 10 },
  { id: 'games:marathon', category: 'games', group: 'physical', title: 'Marathon', subtitle: '42.195 km history, sub-2-hour breakthroughs & World Majors', targetCount: 10 },
  { id: 'games:fencing', category: 'games', group: 'physical', title: 'Fencing', subtitle: 'Foil, Épée, Sabre blades, right-of-way rules & piste zones', targetCount: 10 },
  { id: 'games:taekwondo', category: 'games', group: 'physical', title: 'Taekwondo', subtitle: 'Korean martial art, poomsae, high spinning kicks & Olympic scoring', targetCount: 10 },
  { id: 'games:karate', category: 'games', group: 'physical', title: 'Karate', subtitle: 'Kata, kumite, dojo etiquette, belt ranks & Okinawan origins', targetCount: 10 },
  { id: 'games:judo', category: 'games', group: 'physical', title: 'Judo', subtitle: 'Jigoro Kano, ippon throws, waza-ari & grappling submissions', targetCount: 10 },
  { id: 'games:weightlifting', category: 'games', group: 'physical', title: 'Weightlifting', subtitle: 'Snatch, Clean & Jerk, platform rules & Mirabai Chanu legacy', targetCount: 10 },
  { id: 'games:rowing', category: 'games', group: 'physical', title: 'Rowing', subtitle: 'Sculls vs sweep oars, coxswain strategy & 2,000m regatta courses', targetCount: 10 },
  { id: 'games:canoeing', category: 'games', group: 'physical', title: 'Canoeing', subtitle: 'Single-blade paddles, sprint lanes & whitewater slalom gates', targetCount: 10 },
  { id: 'games:water-polo', category: 'games', group: 'physical', title: 'Water Polo', subtitle: '7-player pool teams, eggbeater treading & 30s shot clock rules', targetCount: 10 },
  { id: 'games:sepak-takraw', category: 'games', group: 'physical', title: 'Sepak Takraw', subtitle: 'Rattan ball kick volleyball, Regu trios & acrobatic bicycle spikes', targetCount: 10 },
  { id: 'games:dodgeball', category: 'games', group: 'physical', title: 'Dodgeball', subtitle: 'Opening rush, catch eliminations, court lines & team revivals', targetCount: 10 },
  { id: 'games:squash', category: 'games', group: 'physical', title: 'Squash', subtitle: 'Tin out-of-bounds, front wall glass court & 11-point rally scoring', targetCount: 10 },
  { id: 'games:puzzles-brain-games', category: 'games', group: 'physical', title: 'Puzzles and Brain Games', subtitle: 'Sudoku, Rubik’s Cube, Tangrams, Go, Checkers & logic puzzles', targetCount: 10 },
];

// 25 Movie Languages + 10 Movie Genres = 35 Topics
export const MOVIES_TOPICS: TopicDefinition[] = [
  // Languages (1-25)
  { id: 'movies:telugu', category: 'movies', group: 'language', title: 'Telugu Cinema', subtitle: 'Tollywood classics, blockbusters, directors & music', targetCount: 100 },
  { id: 'movies:hindi', category: 'movies', group: 'language', title: 'Hindi Cinema / Bollywood', subtitle: 'Bollywood milestones, filmmakers, awards & songs', targetCount: 100 },
  { id: 'movies:tamil', category: 'movies', group: 'language', title: 'Tamil Cinema', subtitle: 'Kollywood landmarks, actors, composers & directors', targetCount: 100 },
  { id: 'movies:malayalam', category: 'movies', group: 'language', title: 'Malayalam Cinema', subtitle: 'Mollywood storytelling, realism, legends & classics', targetCount: 50 },
  { id: 'movies:kannada', category: 'movies', group: 'language', title: 'Kannada Cinema', subtitle: 'Sandalwood pioneers, pan-Indian hits & cultural gems', targetCount: 50 },
  { id: 'movies:bengali', category: 'movies', group: 'language', title: 'Bengali Cinema', subtitle: 'Satyajit Ray, Tollywood Kolkata & arthouse heritage', targetCount: 50 },
  { id: 'movies:marathi', category: 'movies', group: 'language', title: 'Marathi Cinema', subtitle: 'Dadasaheb Phalke roots, National Award hits & theater craft', targetCount: 50 },
  { id: 'movies:punjabi', category: 'movies', group: 'language', title: 'Punjabi Cinema', subtitle: 'Pollywood comedies, folk epics & music-driven blockbusters', targetCount: 50 },
  { id: 'movies:gujarati', category: 'movies', group: 'language', title: 'Gujarati Cinema', subtitle: 'Dhollywood revival, family dramas & acclaimed features', targetCount: 50 },
  { id: 'movies:english', category: 'movies', group: 'language', title: 'English Cinema / Hollywood', subtitle: 'Hollywood cinema, Academy Awards, franchises & directors', targetCount: 100 },
  { id: 'movies:korean', category: 'movies', group: 'language', title: 'Korean Movies', subtitle: 'Bong Joon-ho, Park Chan-wook, Parasite & K-cinema thrillers', targetCount: 50 },
  { id: 'movies:japanese', category: 'movies', group: 'language', title: 'Japanese Movies', subtitle: 'Kurosawa, Studio Ghibli, Godzilla & Japanese film craft', targetCount: 50 },
  { id: 'movies:chinese', category: 'movies', group: 'language', title: 'Chinese Movies', subtitle: 'Wuxia epics, Hong Kong action, Zhang Yimou & Wong Kar-wai', targetCount: 50 },
  { id: 'movies:spanish', category: 'movies', group: 'language', title: 'Spanish Movies', subtitle: 'Almodóvar, Del Toro, Latin American & Iberian classics', targetCount: 50 },
  { id: 'movies:french', category: 'movies', group: 'language', title: 'French Movies', subtitle: 'French New Wave, Cannes classics, Lumière roots & hits', targetCount: 50 },
  { id: 'movies:german', category: 'movies', group: 'language', title: 'German Movies', subtitle: 'Expressionism, Fritz Lang, Herzog & modern German cinema', targetCount: 50 },
  { id: 'movies:italian', category: 'movies', group: 'language', title: 'Italian Movies', subtitle: 'Neorealism, Fellini, Sergio Leone & Morricone scores', targetCount: 50 },
  { id: 'movies:arabic', category: 'movies', group: 'language', title: 'Arabic Movies', subtitle: 'Egyptian golden age, Youssef Chahine & Arab cinema voices', targetCount: 50 },
  { id: 'movies:turkish', category: 'movies', group: 'language', title: 'Turkish Movies', subtitle: 'Nuri Bilge Ceylan, Palme d’Or winners & Yeşilçam classics', targetCount: 50 },
  { id: 'movies:persian', category: 'movies', group: 'language', title: 'Persian Movies', subtitle: 'Kiarostami, Asghar Farhadi, Majid Majidi & Oscar milestones', targetCount: 50 },
  { id: 'movies:indonesian', category: 'movies', group: 'language', title: 'Indonesian Movies', subtitle: 'The Raid martial arts, horror & Southeast Asian hits', targetCount: 50 },
  { id: 'movies:thai', category: 'movies', group: 'language', title: 'Thai Movies', subtitle: 'Ong-Bak, Apichatpong Weerasethakul & Thai genre cinema', targetCount: 50 },
  { id: 'movies:vietnamese', category: 'movies', group: 'language', title: 'Vietnamese Movies', subtitle: 'Tran Anh Hung, diaspora cinema & historical epics', targetCount: 50 },
  { id: 'movies:filipino', category: 'movies', group: 'language', title: 'Filipino Movies', subtitle: 'Lino Brocka, Lav Diaz & Philippine independent cinema', targetCount: 50 },
  { id: 'movies:russian', category: 'movies', group: 'language', title: 'Russian Movies', subtitle: 'Eisenstein montage, Tarkovsky & Mosfilm masterpieces', targetCount: 50 },
  { id: 'movies:bhojpuri', category: 'movies', group: 'language', title: 'Bhojpuri & Regional Cinema', subtitle: 'Regional Indian cinema classics, music & cultural milestones', targetCount: 10 },
  { id: 'movies:scandinavian', category: 'movies', group: 'language', title: 'Scandinavian Movies', subtitle: 'Bergman, Dogme 95, Nordic auteurs & Cannes/Oscar winners', targetCount: 10 },
  // Genres (28-40)
  { id: 'movies:genre-action', category: 'movies', group: 'genre', title: 'Action Movies', subtitle: 'Stunts, espionage sagas, martial arts & blockbuster choreography', targetCount: 50 },
  { id: 'movies:genre-comedy', category: 'movies', group: 'genre', title: 'Comedy Movies', subtitle: 'Slapstick, buddy comedies, satire & iconic comic duos', targetCount: 50 },
  { id: 'movies:genre-drama', category: 'movies', group: 'genre', title: 'Drama Movies', subtitle: 'Biopics, courtroom epics, character studies & Oscar winners', targetCount: 50 },
  { id: 'movies:genre-thriller', category: 'movies', group: 'genre', title: 'Thriller Movies', subtitle: 'Psychological suspense, Hitchcockian twists & heist tension', targetCount: 50 },
  { id: 'movies:genre-mystery', category: 'movies', group: 'genre', title: 'Mystery Movies', subtitle: 'Whodunits, detective noir, clues & puzzle narratives', targetCount: 50 },
  { id: 'movies:genre-horror', category: 'movies', group: 'genre', title: 'Horror Movies', subtitle: 'Supernatural classics, gothic monsters & modern chillers', targetCount: 50 },
  { id: 'movies:genre-scifi', category: 'movies', group: 'genre', title: 'Science Fiction Movies', subtitle: 'Space odysseys, AI futures, time travel & cyberpunk', targetCount: 50 },
  { id: 'movies:genre-fantasy', category: 'movies', group: 'genre', title: 'Fantasy Movies', subtitle: 'Mythic quests, magical worlds, lore & epic sagas', targetCount: 50 },
  { id: 'movies:genre-animated', category: 'movies', group: 'genre', title: 'Animated Movies', subtitle: 'Pixar, Disney, stop-motion & 3D animation milestones', targetCount: 50 },
  { id: 'movies:genre-anime', category: 'movies', group: 'genre', title: 'Anime Movies', subtitle: 'Miyazaki, Shinkai, Kon & Japanese theatrical animation', targetCount: 50 },
  { id: 'movies:genre-biopic', category: 'movies', group: 'genre', title: 'Biographical Movies', subtitle: 'True-life portraits of scientists, artists, leaders & icons', targetCount: 10 },
  { id: 'movies:genre-musical', category: 'movies', group: 'genre', title: 'Musical Movies', subtitle: 'Broadway adaptations, classic songbooks & Oscar-winning scores', targetCount: 10 },
  { id: 'movies:genre-documentary', category: 'movies', group: 'genre', title: 'Documentary Cinema', subtitle: 'Nonfiction landmarks, wildlife features & Oscar shorts', targetCount: 10 },
];

// 35 General Knowledge Topics
export const GK_TOPICS: TopicDefinition[] = [
  { id: 'gk:indian-history', category: 'general-knowledge', group: 'core', title: 'Indian History', subtitle: 'Indus Valley, empires, freedom struggle & constitutional era', targetCount: 50 },
  { id: 'gk:world-history', category: 'general-knowledge', group: 'core', title: 'World History', subtitle: 'Revolutions, Renaissance, world wars & global turning points', targetCount: 50 },
  { id: 'gk:ancient-civilizations', category: 'general-knowledge', group: 'core', title: 'Ancient Civilizations', subtitle: 'Mesopotamia, Egypt, Greece, Rome, Maya & Indus heritage', targetCount: 50 },
  { id: 'gk:indian-geography', category: 'general-knowledge', group: 'core', title: 'Indian Geography', subtitle: 'Himalayas, Western Ghats, monsoons, soils & biosphere parks', targetCount: 50 },
  { id: 'gk:world-geography', category: 'general-knowledge', group: 'core', title: 'World Geography', subtitle: 'Continents, time zones, straits, islands & tectonic plates', targetCount: 50 },
  { id: 'gk:countries-capitals', category: 'general-knowledge', group: 'core', title: 'Countries and Capitals', subtitle: 'Sovereign nations, capital cities & currencies worldwide', targetCount: 50 },
  { id: 'gk:flags-symbols', category: 'general-knowledge', group: 'core', title: 'Flags and National Symbols', subtitle: 'Emblems, tricolors, national birds, flowers & mottos', targetCount: 50 },
  { id: 'gk:indian-states-capitals', category: 'general-knowledge', group: 'core', title: 'Indian States and Capitals', subtitle: '28 states, 8 Union Territories, capitals & official languages', targetCount: 50 },
  { id: 'gk:rivers-lakes-oceans', category: 'general-knowledge', group: 'core', title: 'Rivers, Lakes and Oceans', subtitle: 'Nile, Amazon, Ganga, Mariana Trench & freshwater basins', targetCount: 50 },
  { id: 'gk:mountains-deserts', category: 'general-knowledge', group: 'core', title: 'Mountains and Deserts', subtitle: 'Everest, K2, Andes, Sahara, Thar & Atacama landscapes', targetCount: 50 },
  { id: 'gk:physics', category: 'general-knowledge', group: 'core', title: 'Physics', subtitle: 'Motion, optics, electromagnetism, relativity & quantum basics', targetCount: 50 },
  { id: 'gk:chemistry', category: 'general-knowledge', group: 'core', title: 'Chemistry', subtitle: 'Periodic table, acids, bonds, reactions & everyday compounds', targetCount: 50 },
  { id: 'gk:biology', category: 'general-knowledge', group: 'core', title: 'Biology', subtitle: 'Cells, genetics, ecosystems, evolution & plant physiology', targetCount: 50 },
  { id: 'gk:human-body', category: 'general-knowledge', group: 'core', title: 'Human Body', subtitle: 'Organs, skeletal system, blood groups, hormones & nutrition', targetCount: 50 },
  { id: 'gk:space-astronomy', category: 'general-knowledge', group: 'core', title: 'Space and Astronomy', subtitle: 'Planets, ISRO, NASA, exoplanets, black holes & telescopes', targetCount: 50 },
  { id: 'gk:environment-climate', category: 'general-knowledge', group: 'core', title: 'Environment and Climate', subtitle: 'Biodiversity, ozone layer, renewables & climate treaties', targetCount: 50 },
  { id: 'gk:inventions-inventors', category: 'general-knowledge', group: 'core', title: 'Inventions and Inventors', subtitle: 'Printing press, electricity, World Wide Web & pioneers', targetCount: 50 },
  { id: 'gk:scientific-discoveries', category: 'general-knowledge', group: 'core', title: 'Scientific Discoveries', subtitle: 'Penicillin, DNA structure, gravity, X-rays & vaccines', targetCount: 50 },
  { id: 'gk:technology-computers', category: 'general-knowledge', group: 'core', title: 'Technology and Computers', subtitle: 'Hardware, CPUs, operating systems, cloud & data units', targetCount: 50 },
  { id: 'gk:ai-robotics', category: 'general-knowledge', group: 'core', title: 'Artificial Intelligence and Robotics', subtitle: 'Machine learning, neural networks, transformers & autonomous bots', targetCount: 50 },
  { id: 'gk:internet-cyber-safety', category: 'general-knowledge', group: 'core', title: 'Internet and Cyber Safety', subtitle: 'HTTPS, phishing defense, encryption, DNS & digital hygiene', targetCount: 50 },
  { id: 'gk:mathematics', category: 'general-knowledge', group: 'core', title: 'Mathematics', subtitle: 'Prime numbers, geometry, percentages, algebra & sequences', targetCount: 50 },
  { id: 'gk:logical-reasoning', category: 'general-knowledge', group: 'core', title: 'Logical Reasoning', subtitle: 'Number patterns, analogies, syllogisms, clocks & puzzles', targetCount: 50 },
  { id: 'gk:indian-constitution', category: 'general-knowledge', group: 'core', title: 'Indian Constitution', subtitle: 'Fundamental Rights, Preamble, Articles, Amendments & Directive Principles', targetCount: 50 },
  { id: 'gk:indian-politics', category: 'general-knowledge', group: 'core', title: 'Indian Politics and Government', subtitle: 'Parliament, Judiciary, Election Commission & federal structure', targetCount: 50 },
  { id: 'gk:world-organizations', category: 'general-knowledge', group: 'core', title: 'World Organizations', subtitle: 'UN, WHO, UNESCO, IMF, WTO, BRICS & ASEAN headquarters', targetCount: 50 },
  { id: 'gk:economics-finance', category: 'general-knowledge', group: 'core', title: 'Economics and Finance Basics', subtitle: 'GDP, inflation, RBI, UPI, budgets & capital markets', targetCount: 50 },
  { id: 'gk:current-affairs', category: 'general-knowledge', group: 'core', title: 'Current Affairs', subtitle: 'Dated milestones, summits, science missions & global headlines', targetCount: 50 },
  { id: 'gk:sports-gk', category: 'general-knowledge', group: 'core', title: 'Sports General Knowledge', subtitle: 'Trophies, Olympic history, stadium records & rules', targetCount: 50 },
  { id: 'gk:awards-honours', category: 'general-knowledge', group: 'core', title: 'Awards and Honours', subtitle: 'Nobel Prize, Bharat Ratna, Padma awards, Booker & Oscars', targetCount: 50 },
  { id: 'gk:books-authors', category: 'general-knowledge', group: 'core', title: 'Books and Authors', subtitle: 'World classics, Indian literature & timeless biographies', targetCount: 50 },
  { id: 'gk:art-culture', category: 'general-knowledge', group: 'core', title: 'Art and Culture', subtitle: 'Classical dances, Hindustani/Carnatic music & heritage crafts', targetCount: 50 },
  { id: 'gk:festivals-traditions', category: 'general-knowledge', group: 'core', title: 'Festivals and Traditions', subtitle: 'Sankranti, Diwali, Onam, Hornbill & cultural celebrations', targetCount: 50 },
  { id: 'gk:famous-personalities', category: 'general-knowledge', group: 'core', title: 'Famous Personalities', subtitle: 'Scientists, leaders, reformers & global changemakers', targetCount: 50 },
  { id: 'gk:world-wonders', category: 'general-knowledge', group: 'core', title: 'World Wonders and Landmarks', subtitle: 'Taj Mahal, Petra, Machu Picchu, Colosseum & UNESCO sites', targetCount: 50 },
  { id: 'gk:space-missions-india', category: 'general-knowledge', group: 'core', title: 'ISRO & Indian Space Missions', subtitle: 'Chandrayaan-3, Aditya-L1, Mangalyaan, Gaganyaan & launch vehicles', targetCount: 10 },
  { id: 'gk:banking-monetary-policy', category: 'general-knowledge', group: 'core', title: 'Banking & Monetary Policy', subtitle: 'RBI, Repo Rate, NPCI/UPI, SEBI, NABARD & CRR essentials', targetCount: 10 },
  { id: 'gk:natural-disasters-earth', category: 'general-knowledge', group: 'core', title: 'Natural Wonders & Earth Science', subtitle: 'Earthquakes, Ring of Fire, tsunamis, volcanoes & El Niño', targetCount: 10 },
  { id: 'gk:currencies-of-world', category: 'general-knowledge', group: 'core', title: 'World Currencies', subtitle: 'Global legal tender, currency codes, symbols & central banks', targetCount: 10 },
  { id: 'gk:digital-tech-milestones', category: 'general-knowledge', group: 'core', title: 'Digital Technology Milestones', subtitle: 'WWW, Linux, TCP/IP, transistors, DNS & computing pioneers', targetCount: 10 },
];

// Sports Category Multi-Discipline Arenas (Cricket & Football live in Games Physical section)
export const SPORTS_TOPICS: TopicDefinition[] = [
  { id: 'sports:olympics-athletics', category: 'sports', group: 'core', title: 'Olympics & Athletics', subtitle: 'Track & field events, Olympic rings, records & Indian medalists', targetCount: 50 },
  { id: 'sports:badminton-tennis', category: 'sports', group: 'core', title: 'Badminton & Tennis', subtitle: 'Grand Slams, Thomas Cup, scoring rules & court surfaces', targetCount: 50 },
  { id: 'sports:kabaddi-basketball', category: 'sports', group: 'core', title: 'Kabaddi & Basketball', subtitle: 'Pro Kabaddi raid rules, NBA scoring, court dimensions & tactics', targetCount: 50 },
];

export const SCHOOL_CLASSES = Array.from({ length: 10 }, (_, idx) => {
  const num = idx + 1;
  return {
    id: `class-${num}`,
    label: `Class ${num}`,
    subjects:
      num <= 5
        ? ['English', 'Mathematics', 'Science', 'Social Studies']
        : ['Mathematics', 'Science', 'Social Studies', 'English'],
  };
});

export const INTERMEDIATE_YEARS = [
  {
    id: 'inter-1',
    label: '1st Year',
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology'],
  },
  {
    id: 'inter-2',
    label: '2nd Year',
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology'],
  },
];

export const BTECH_YEARS = [
  { id: 'y1', label: '1st Year' },
  { id: 'y2', label: '2nd Year' },
  { id: 'y3', label: '3rd Year' },
  { id: 'y4', label: '4th Year' },
] as const;

export const BTECH_BRANCHES: BTechBranchId[] = ['CSE', 'AIML', 'ECE', 'EEE', 'Civil', 'Mechanical'];

export const BTECH_SUBJECTS_MAP: Record<string, Record<BTechBranchId, string[]>> = {
  y1: {
    CSE: ['Engineering Mathematics I', 'Programming in C', 'Engineering Physics'],
    AIML: ['Linear Algebra & Calculus', 'Python Programming', 'Engineering Physics'],
    ECE: ['Engineering Mathematics I', 'Basic Electronics', 'Engineering Physics'],
    EEE: ['Engineering Mathematics I', 'Basic Electrical Engineering', 'Engineering Physics'],
    Civil: ['Engineering Mathematics I', 'Engineering Mechanics', 'Engineering Chemistry'],
    Mechanical: ['Engineering Mathematics I', 'Engineering Mechanics', 'Engineering Drawing & Materials'],
  },
  y2: {
    CSE: ['Data Structures', 'Database Management Systems', 'Computer Organization'],
    AIML: ['Data Structures & Algorithms', 'Probability & Statistics', 'Discrete Mathematics'],
    ECE: ['Electronic Devices & Circuits', 'Signals & Systems', 'Digital Logic Design'],
    EEE: ['Electrical Circuit Analysis', 'Electromagnetic Fields', 'DC Machines & Transformers'],
    Civil: ['Strength of Materials', 'Surveying', 'Fluid Mechanics'],
    Mechanical: ['Engineering Thermodynamics', 'Strength of Materials', 'Fluid Mechanics'],
  },
  y3: {
    CSE: ['Operating Systems', 'Computer Networks', 'Design & Analysis of Algorithms'],
    AIML: ['Machine Learning', 'Artificial Neural Networks', 'Natural Language Processing'],
    ECE: ['Microprocessors & Microcontrollers', 'Analog & Digital Communication', 'Control Systems'],
    EEE: ['Power Systems', 'Power Electronics', 'Control Systems'],
    Civil: ['Structural Analysis', 'Geotechnical Engineering', 'Concrete Technology'],
    Mechanical: ['Theory of Machines', 'Heat Transfer', 'Manufacturing Technology'],
  },
  y4: {
    CSE: ['Cloud Computing', 'Compiler Design', 'Cybersecurity'],
    AIML: ['Deep Learning & Computer Vision', 'Generative AI & LLMs', 'MLOps & Big Data'],
    ECE: ['VLSI Design', 'Embedded Systems', 'Wireless & Optical Networks'],
    EEE: ['High Voltage Engineering', 'Smart Grids & Renewable Energy', 'Electric Drives'],
    Civil: ['Transportation Engineering', 'Environmental Engineering', 'Construction Management'],
    Mechanical: ['CAD/CAM & Automation', 'Robotics Engineering', 'Refrigeration & Air Conditioning'],
  },
};

export function slugifyTopic(str: string): string {
  return str
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function buildSubjectTopics(): TopicDefinition[] {
  const topics: TopicDefinition[] = [];

  for (const cls of SCHOOL_CLASSES) {
    for (const subject of cls.subjects) {
      topics.push({
        id: `subject:school:${cls.id}:${slugifyTopic(subject)}`,
        category: 'subject-knowledge',
        track: 'school' as SubjectTrackId,
        levelLabel: cls.label,
        title: subject,
        subtitle: `School · ${cls.label}`,
        targetCount: 50,
      });
    }
  }

  for (const yr of INTERMEDIATE_YEARS) {
    for (const subject of yr.subjects) {
      topics.push({
        id: `subject:inter:${yr.id}:${slugifyTopic(subject)}`,
        category: 'subject-knowledge',
        track: 'intermediate' as SubjectTrackId,
        levelLabel: yr.label,
        title: subject,
        subtitle: `Intermediate · ${yr.label}`,
        targetCount: 50,
      });
    }
  }

  for (const yr of BTECH_YEARS) {
    for (const branch of BTECH_BRANCHES) {
      const subjects = BTECH_SUBJECTS_MAP[yr.id][branch];
      for (const subject of subjects) {
        topics.push({
          id: `subject:btech:${yr.id}:${branch.toLowerCase()}:${slugifyTopic(subject)}`,
          category: 'subject-knowledge',
          track: 'btech' as SubjectTrackId,
          levelLabel: yr.label,
          branch,
          title: subject,
          subtitle: `B.Tech · ${yr.label} · ${branch}`,
          targetCount: 50,
        });
      }
    }
  }

  return topics;
}

export const SUBJECT_TOPICS: TopicDefinition[] = buildSubjectTopics();

export const BUILTIN_TOPICS: TopicDefinition[] = [
  ...GAMES_TOPICS,
  ...MOVIES_TOPICS,
  ...GK_TOPICS,
  ...SPORTS_TOPICS,
  ...SUBJECT_TOPICS,
];
