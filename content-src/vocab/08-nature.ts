import { vgroup } from '../dsl';

export default vgroup({
  id: 'nature',
  title: 'Nature and Environment',
  blurb: 'Climate change, sustainability, pollution, energy and wildlife.',
  topics: [
    {
      id: 'v-environment',
      title: 'Climate Change and Sustainability',
      level: 'B2',
      blurb: 'Discussing environmental problems and solutions.',
      discuss: ['What do you personally do to protect the environment?', 'Should flying be more expensive to reduce emissions?', 'Which environmental problem worries you most?'],
      words: [
        'climate change|noun|B1+|ˈklaɪmət tʃeɪndʒ|long-term changes in the Earth’s weather patterns|изменение климата|*Climate change* is causing more extreme weather.|We must act now to slow *climate change*.|tackle climate change;effects of climate change|global warming||n|',
        'carbon footprint|noun|B2|ˈkɑːbən ˈfʊtprɪnt|the amount of carbon dioxide your activities produce|углеродный след|Flying increases your *carbon footprint*.|I’m trying to reduce my *carbon footprint*.|reduce your carbon footprint|emissions||n|',
        'emissions|noun|B2|iˈmɪʃnz|gases sent into the air|выбросы|Cars produce harmful *emissions*.|The country aims to cut *emissions* by half.|carbon emissions;reduce emissions;greenhouse gas emissions|pollution||f|',
        'renewable energy|noun|B2|rɪˈnjuːəbl ˈenədʒi|energy from sources that don’t run out, like wind and sun|возобновляемая энергия|Denmark gets half its power from *renewable energy*.|Investment in *renewable energy* is growing.|invest in renewable energy|clean energy|fossil fuels|n|',
        'fossil fuels|noun|B2|ˈfɒsl ˈfjuːəlz|fuels like coal, oil and gas|ископаемое топливо|We need to stop burning *fossil fuels*.|*Fossil fuels* are a major cause of pollution.|burn fossil fuels;dependence on fossil fuels|coal;oil|renewables|n|',
        'sustainable|adjective|B2|səˈsteɪnəbl|able to continue without harming the environment|устойчивый, экологичный|We need more *sustainable* farming methods.|Is fast fashion *sustainable*?|sustainable development;sustainable energy|eco-friendly;green|unsustainable|n|',
        'recycle|verb|B1|ˌriːˈsaɪkl|to treat waste so it can be used again|перерабатывать|We *recycle* all our glass and paper.|Only 9% of plastic is *recycled*.|recycle waste;recycling bin|reuse|throw away|n|',
        'pollution|noun|B1|pəˈluːʃn|harmful substances in air, water or soil|загрязнение|Air *pollution* is a big problem in many cities.|Plastic *pollution* is killing marine life.|air pollution;reduce pollution;noise pollution|contamination||n|',
        'endangered|adjective|B2|ɪnˈdeɪndʒəd|at risk of disappearing completely|находящийся под угрозой исчезновения|Tigers are an *endangered* species.|The project protects *endangered* birds.|endangered species;critically endangered|threatened||n|',
        'deforestation|noun|B2|diːˌfɒrɪˈsteɪʃn|cutting down large areas of forest|вырубка лесов|*Deforestation* in the Amazon is accelerating.|*Deforestation* destroys animal habitats.|tackle deforestation|clearing of forests|reforestation|f|',
        'drought|noun|B2|draʊt|a long period with little or no rain|засуха|The *drought* destroyed most of the crops.|Southern Europe is facing a severe *drought*.|severe drought;long drought|dry spell|flood|n|',
        'flood|noun|B1|flʌd|a large amount of water covering land that is usually dry|наводнение|The *floods* forced thousands from their homes.|Heavy rain caused *floods* in the valley.|flash flood;flood warning|deluge|drought|n|',
        'single-use plastic|noun|B2|ˈsɪŋɡl juːs ˈplæstɪk|plastic items used once and then thrown away|одноразовый пластик|The EU has banned many *single-use plastics*.|Avoid *single-use plastic* bags.|ban single-use plastic|disposable plastic||n|',
        'habitat|noun|B2|ˈhæbɪtæt|the natural home of an animal or plant|среда обитания|Pollution is destroying the bears’ natural *habitat*.|Wetlands are an important *habitat* for birds.|natural habitat;loss of habitat|environment||f|',
        'eco-friendly|adjective|B2|ˌiːkəʊ ˈfrendli|not harmful to the environment|экологичный|We use *eco-friendly* cleaning products.|Electric scooters are an *eco-friendly* way to travel.|eco-friendly products|green;environmentally friendly|harmful|n|',
        'waste|noun|B1+|weɪst|unwanted materials; using something carelessly|отходы; трата|Restaurants throw away tons of food *waste*.|It’s a *waste* of money to buy bottled water.|food waste;reduce waste;waste of time|rubbish;garbage||n|',
        'conserve|verb|B2|kənˈsɜːv|to use less of something to protect it|экономить, сохранять|We must *conserve* water during the summer.|Turn off lights to *conserve* energy.|conserve energy;conserve water|save;preserve|waste|f|',
        'greenhouse effect|noun|B2|ˈɡriːnhaʊs ɪˌfekt|the warming of the Earth caused by gases trapping heat|парниковый эффект|The *greenhouse effect* is making the planet warmer.|Carbon dioxide contributes to the *greenhouse effect*.|||n|',
        'extreme weather|noun|B2|ɪkˈstriːm ˈweðə|very unusual and severe weather|экстремальная погода|*Extreme weather* is becoming more common.|Insurance costs rise because of *extreme weather*.|extreme weather events|severe weather||n|',
        'go green|phrase|B2|ɡəʊ ɡriːn|to start living in a more environmentally friendly way|перейти на экологичный образ жизни|Many companies are trying to *go green*.|We *went green* by installing solar panels.|go green at home|||i|',
      ],
      g: ['Taking the train instead of flying reduces your carbon {footprint|footstep|fingerprint|mark}. # carbon footprint.', 'We need to reduce {emissions|missions|emotions|omissions} from cars. # emissions = gases released.', 'The panda is an {endangered|dangerous|endangering|in danger of} species. # endangered species.'],
    },
  ],
});
