import { vgroup } from '../dsl';

export default vgroup({
  id: 'psychology',
  title: 'Psychology and Personal Development',
  blurb: 'Motivation, confidence, stress, habits, decisions and growth.',
  topics: [
    {
      id: 'v-motivation-growth',
      title: 'Motivation, Stress and Personal Growth',
      level: 'B2',
      blurb: 'Words for talking about goals, mindset, stress and self-improvement.',
      discuss: ['What motivates you to keep learning English?', 'How do you deal with stress?', 'When did you last step out of your comfort zone?'],
      words: [
        'motivated|adjective|B1+|ˈməʊtɪveɪtɪd|wanting to do something and making an effort|мотивированный|I feel more *motivated* when I set clear goals.|The team is highly *motivated*.|highly motivated;stay motivated|driven;enthusiastic|unmotivated|n|',
        'set goals|phrase|B1+|set ɡəʊlz|to decide what you want to achieve|ставить цели|*Set* realistic *goals* for each week.|Successful people *set goals* and review them.|set realistic goals;set a goal|plan||n|✗ put goals → ✓ set goals',
        'comfort zone|noun|B2|ˈkʌmfət zəʊn|a situation where you feel safe and relaxed|зона комфорта|Moving abroad pushed me out of my *comfort zone*.|Growth starts outside your *comfort zone*.|step out of your comfort zone;leave your comfort zone|||n|',
        'self-esteem|noun|B2|ˌself ɪˈstiːm|confidence in your own value|самооценка|Bullying can damage children’s *self-esteem*.|Exercise can boost *self-esteem*.|low self-esteem;boost self-esteem|self-worth;self-respect||n|',
        'resilient|adjective|B2|rɪˈzɪliənt|able to recover quickly from difficulties|стойкий, жизнестойкий|Children are often very *resilient*.|*Resilient* people learn from failure.|emotionally resilient|tough;adaptable|fragile|n|',
        'cope with|phrasal verb|B2|kəʊp wɪð|to deal successfully with a difficult situation|справляться с|How do you *cope with* stress at work?|She *coped with* the loss remarkably well.|cope with pressure;cope with change|deal with;manage|struggle with|n|',
        'procrastination|noun|B2|prəˌkræstɪˈneɪʃn|the habit of delaying things you should do|прокрастинация|*Procrastination* is the enemy of productivity.|Breaking tasks into steps helps reduce *procrastination*.|beat procrastination|delay;putting off||n|',
        'mindset|noun|B2|ˈmaɪndset|a person’s way of thinking and attitudes|образ мышления|A growth *mindset* helps you learn from mistakes.|Changing your *mindset* takes time.|growth mindset;positive mindset|attitude;outlook||n|',
        'overthink|verb|B2|ˌəʊvəˈθɪŋk|to think about something too much|слишком много думать|Don’t *overthink* it — just send the email.|I tend to *overthink* small decisions.|overthink things|dwell on||n|',
        'burn out|phrasal verb|B2|bɜːn aʊt|to become exhausted from working too hard|выгореть|If you don’t rest, you’ll *burn out*.|Many nurses *burned out* during the pandemic.|burn out at work|exhaust yourself||n|',
        'willpower|noun|B2|ˈwɪlpaʊə|the ability to control your actions and resist temptation|сила воли|It takes a lot of *willpower* to stop smoking.|I don’t have the *willpower* to diet.|strong willpower|self-control;determination||n|',
        'setback|noun|B2|ˈsetbæk|a problem that delays progress|неудача, препятствие|The injury was a major *setback* for her career.|Don’t let one *setback* stop you.|suffer a setback;minor setback|obstacle;hitch|breakthrough|n|',
        'achieve|verb|B1+|əˈtʃiːv|to succeed in doing something after effort|достигать|She *achieved* her goal of running a marathon.|What do you want to *achieve* this year?|achieve a goal;achieve success|accomplish;attain|fail|n|✗ achieve to do → ✓ manage to do / achieve something',
        'cognitive bias|noun|B2+|ˈkɒɡnətɪv ˈbaɪəs|a systematic error in thinking|когнитивное искажение|Confirmation bias is a common *cognitive bias*.|*Cognitive biases* affect our decisions.|type of cognitive bias|||f|',
        'gut feeling|noun|B2|ɡʌt ˈfiːlɪŋ|a strong belief based on intuition rather than facts|чутьё, интуиция|I had a *gut feeling* that something was wrong.|Sometimes you should trust your *gut feeling*.|trust your gut feeling|intuition;hunch||i|',
        'emotional intelligence|noun|B2|ɪˈməʊʃənl ɪnˈtelɪdʒəns|the ability to understand and manage emotions|эмоциональный интеллект|Good leaders have high *emotional intelligence*.|*Emotional intelligence* can be developed.|high emotional intelligence|EQ||f|',
        'anxiety|noun|B2|æŋˈzaɪəti|a feeling of worry and nervousness|тревога|Social media can increase *anxiety*.|Breathing exercises help with *anxiety*.|suffer from anxiety;feelings of anxiety|worry;unease|calm|n|',
        'step by step|phrase|B1|step baɪ step|gradually, one stage at a time|шаг за шагом|Learn the skill *step by step*.|We’ll solve the problem *step by step*.|step-by-step guide|gradually||n|',
        'push yourself|phrase|B2|pʊʃ jɔːˈself|to make yourself work harder|выкладываться, заставлять себя|You need to *push yourself* if you want to improve.|Don’t *push yourself* too hard after an injury.|push yourself to the limit|challenge yourself|take it easy|n|',
        'make progress|phrase|B1+|meɪk ˈprəʊɡres|to improve or develop|делать успехи|You’ve *made* great *progress* this term.|We’re *making progress* on the project.|make good progress;make rapid progress|improve|fall behind|n|✗ do progress → ✓ make progress',
      ],
      g: ['You’ve made great {progress|progresses|a progress|progressing} in English this year. # make progress (uncountable).', 'Moving abroad forced me to step out of my comfort {zone|area|place|space}. # comfort zone.', 'I had a {gut|guts|stomach|belly} feeling that the deal was too good to be true. # gut feeling.'],
    },
  ],
});
