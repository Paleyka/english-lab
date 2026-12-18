import { vgroup } from '../dsl';

export default vgroup({
  id: 'culture',
  title: 'Culture and Media',
  blurb: 'Films, music, books, art, news and media influence.',
  topics: [
    {
      id: 'v-films-media',
      title: 'Films, Series and the News',
      level: 'B1+',
      blurb: 'Talking about what you watch and read, and about the media.',
      discuss: ['What series are you watching at the moment?', 'Where do you get your news, and do you trust it?', 'Describe a film that everyone should see.'],
      words: [
        'plot|noun|B1+|plɒt|the story of a film, book or play|сюжет|The *plot* was too complicated to follow.|I won’t tell you the *plot* — no spoilers!|gripping plot;plot twist|storyline;story||n|',
        'spoiler|noun|B1+|ˈspɔɪlə|information that reveals what happens in a story|спойлер|Don’t read the comments — they’re full of *spoilers*.|*Spoiler* alert: the main character dies.|spoiler alert;contain spoilers|||i|',
        'binge-watch|verb|B2|ˈbɪndʒ wɒtʃ|to watch many episodes of a series one after another|смотреть запоем|We *binge-watched* the whole series in one weekend.|I try not to *binge-watch* on weeknights.|binge-watch a series|||i|',
        'cast|noun|B1+|kɑːst|all the actors in a film or play|актёрский состав|The film has an amazing *cast*.|The whole *cast* came to the premiere.|star-studded cast;supporting cast|actors||n|',
        'gripping|adjective|B2|ˈɡrɪpɪŋ|so exciting that you can’t stop watching or reading|захватывающий|It’s a *gripping* thriller.|The final episode was *gripping*.|gripping story;gripping thriller|thrilling;compelling|boring|n|',
        'overrated|adjective|B2|ˌəʊvəˈreɪtɪd|thought to be better than it really is|переоценённый|I think that film is massively *overrated*.|Is the restaurant *overrated* or really good?|totally overrated|overhyped|underrated|n|',
        'underrated|adjective|B2|ˌʌndəˈreɪtɪd|better than people think|недооценённый|It’s one of the most *underrated* films of the decade.|She’s a really *underrated* singer.|massively underrated|||overrated|n|',
        'review|noun|B1|rɪˈvjuː|an article giving an opinion about a film, book, etc.|рецензия, отзыв|The film got excellent *reviews*.|I always read *reviews* before booking a restaurant.|rave reviews;mixed reviews;write a review|critique||n|',
        'headline|noun|B1+|ˈhedlaɪn|the title of a newspaper story|заголовок|The story made *headlines* around the world.|Don’t just read the *headlines*.|hit the headlines;front-page headline|title||n|',
        'clickbait|noun|B2|ˈklɪkbeɪt|online content designed to attract clicks rather than inform|кликбейт|That article is pure *clickbait*.|*Clickbait* headlines often exaggerate.|clickbait headline|||i|',
        'biased|adjective|B2|ˈbaɪəst|unfairly preferring one side|предвзятый|Some newspapers are politically *biased*.|The report was *biased* against young people.|biased reporting;biased against|one-sided;partial|impartial;objective|n|',
        'fake news|noun|B2|feɪk njuːz|false stories presented as news|фейковые новости|*Fake news* spreads fast online.|Learn to recognise *fake news*.|spread fake news|misinformation|facts|n|',
        'subtitles|noun|B1|ˈsʌbtaɪtlz|words on screen translating or showing what is said|субтитры|I watch films in English with *subtitles*.|Turn on the *subtitles* — I can’t hear them.|with subtitles;English subtitles|captions||n|',
        'critic|noun|B2|ˈkrɪtɪk|a person whose job is to give opinions about films, books, etc.|критик|*Critics* loved the new album.|She’s a respected film *critic*.|film critic;food critic|reviewer||n|',
        'sequel|noun|B2|ˈsiːkwəl|a film or book that continues the story of an earlier one|продолжение|The *sequel* wasn’t as good as the original.|They’re making a *sequel* to the film.|disappointing sequel|follow-up|prequel|n|',
        'streaming service|noun|B2|ˈstriːmɪŋ ˈsɜːvɪs|a company that lets you watch or listen online|стриминговый сервис|How many *streaming services* do you pay for?|*Streaming services* have changed the film industry.|subscribe to a streaming service|platform||n|',
        'documentary|noun|B1|ˌdɒkjuˈmentri|a film about real events or people|документальный фильм|I watched a fascinating *documentary* about whales.|The *documentary* won an award.|nature documentary|factual film||n|',
        'thought-provoking|adjective|B2|ˈθɔːt prəˌvəʊkɪŋ|making you think seriously about something|заставляющий задуматься|It’s a very *thought-provoking* novel.|The talk was *thought-provoking*.|thought-provoking film|stimulating|shallow|n|',
        'influencer|noun|B2|ˈɪnfluənsə|a person who affects others’ opinions through social media|инфлюенсер|Brands pay *influencers* to promote products.|She’s a fitness *influencer* with a million followers.|social media influencer|||n|',
        'cover|verb|B2|ˈkʌvə|to report on an event in the media|освещать (в СМИ)|All the channels *covered* the election.|The story was *covered* in every newspaper.|cover a story;media coverage|report on||n|',
      ],
      g: ['Please don’t tell me the ending — no {spoilers|spoils|spoiling|spoilts}! # spoiler.', 'The film got rave {reviews|critics|views|revisions}. # rave reviews.', 'We {binge-watched|binge-saw|over-watched|marathon-looked} all three seasons in a week. # binge-watch.'],
    },
  ],
});
