import { vgroup } from '../dsl';

export default vgroup({
  id: 'society',
  title: 'Society and Modern Life',
  blurb: 'Education, social issues, cities, inequality and cultural change.',
  topics: [
    {
      id: 'v-social-issues',
      title: 'Social Issues and Urban Life',
      level: 'B2',
      blurb: 'Discussing problems in modern society and life in big cities.',
      discuss: ['What is the biggest social problem in your city?', 'Would you prefer to live in a big city or a small town?', 'How can governments reduce inequality?'],
      words: [
        'inequality|noun|B2|ˌɪnɪˈkwɒləti|an unfair situation where some people have more than others|неравенство|Income *inequality* has grown in many countries.|Education can reduce *inequality*.|social inequality;income inequality;gender inequality|disparity;unfairness|equality|f|',
        'homelessness|noun|B2|ˈhəʊmləsnəs|the situation of having no home|бездомность|*Homelessness* is rising in many cities.|The charity works to end *homelessness*.|tackle homelessness|||n|',
        'affordable housing|noun|B2|əˈfɔːdəbl ˈhaʊzɪŋ|homes that people on average incomes can pay for|доступное жильё|There’s a shortage of *affordable housing*.|The city plans to build more *affordable housing*.|lack of affordable housing|||n|',
        'overcrowded|adjective|B2|ˌəʊvəˈkraʊdɪd|with too many people in it|переполненный|The trains are *overcrowded* at rush hour.|*Overcrowded* classrooms make teaching difficult.|overcrowded city;overcrowded prisons|packed;crammed|empty|n|',
        'rush hour|noun|B1|ˈrʌʃ aʊə|the time when most people travel to or from work|час пик|Avoid driving during *rush hour*.|The metro is packed in *rush hour*.|morning rush hour;evening rush hour|peak time||n|',
        'gentrification|noun|B2+|ˌdʒentrɪfɪˈkeɪʃn|the process by which a poor area becomes richer and more expensive|джентрификация|*Gentrification* has pushed local residents out.|Rents rose sharply after *gentrification*.|process of gentrification|regeneration||f|',
        'unemployment|noun|B1+|ˌʌnɪmˈplɔɪmənt|the state of not having a job; the number of people without jobs|безработица|*Unemployment* fell to 5% last year.|Youth *unemployment* is a serious problem.|high unemployment;unemployment rate;youth unemployment|joblessness|employment|n|',
        'poverty|noun|B1+|ˈpɒvəti|the state of being very poor|бедность|Millions of children live in *poverty*.|The aim is to reduce *poverty* by half.|live in poverty;poverty line;tackle poverty|hardship|wealth|n|',
        'tackle|verb|B2|ˈtækl|to make an effort to deal with a problem|решать (проблему), браться за|The government must *tackle* climate change.|We need to *tackle* the causes of crime.|tackle a problem;tackle an issue|address;deal with|ignore|n|',
        'diverse|adjective|B2|daɪˈvɜːs|including many different types of people or things|разнообразный|London is a very *diverse* city.|We have a *diverse* team from twelve countries.|culturally diverse;diverse range|varied;multicultural|uniform|n|',
        'discrimination|noun|B2|dɪˌskrɪmɪˈneɪʃn|unfair treatment of people because of who they are|дискриминация|Age *discrimination* is illegal at work.|She faced *discrimination* because of her accent.|racial discrimination;fight discrimination|prejudice;bias|equality|f|',
        'volunteer|verb|B1+|ˌvɒlənˈtɪə|to offer to work without being paid|работать волонтёром|I *volunteer* at a food bank on Saturdays.|Many students *volunteer* abroad.|volunteer at;volunteer for|help out||n|',
        'community|noun|B1+|kəˈmjuːnəti|the people living in an area, or sharing interests|сообщество, общество|There’s a strong sense of *community* in our village.|The library is important for the local *community*.|local community;sense of community|neighbourhood||n|',
        'living standards|noun|B2|ˈlɪvɪŋ ˈstændədz|the level of comfort and wealth people have|уровень жизни|*Living standards* have improved since the 1990s.|Rising prices are hurting *living standards*.|raise living standards|standard of living;quality of life||f|',
        'peer pressure|noun|B2|ˈpɪə ˌpreʃə|influence from people of your own age or group|давление сверстников|Teenagers often start smoking because of *peer pressure*.|It’s hard to resist *peer pressure*.|give in to peer pressure;resist peer pressure|social pressure||n|',
        'generation gap|noun|B2|ˌdʒenəˈreɪʃn ɡæp|differences in attitudes between young and older people|конфликт поколений|Technology has widened the *generation gap*.|There’s a big *generation gap* in my family.|bridge the generation gap|||n|',
        'consumerism|noun|B2|kənˈsjuːmərɪzəm|a culture focused on buying things|потребительство|*Consumerism* is bad for the environment.|Black Friday is a symbol of modern *consumerism*.|culture of consumerism|materialism|minimalism|f|',
        'migrate|verb|B2|maɪˈɡreɪt|to move to another country or region to live or work|мигрировать|Millions of people *migrate* to cities every year.|Her grandparents *migrated* from Italy to Argentina.|migrate to;migrate abroad|emigrate;relocate||n|',
        'crime rate|noun|B2|ˈkraɪm reɪt|the number of crimes in an area|уровень преступности|The *crime rate* has fallen in recent years.|Cities with high *crime rates* lose residents.|low crime rate;rising crime rate|||n|',
        'well-funded|adjective|B2|ˌwel ˈfʌndɪd|having enough money from government or donors|хорошо финансируемый|*Well-funded* schools usually get better results.|The project is *well-funded*.|well-funded programme|well-resourced|underfunded|n|',
      ],
      g: ['The new policy aims to {tackle|tickle|attack on|deal} youth unemployment. # tackle a problem.', 'Many teenagers give in to {peer pressure|pair pressure|pier pressure|peer stress}. # peer pressure.', 'There is a serious shortage of {affordable|affording|afforded|affordably} housing in the capital. # affordable housing.'],
    },
  ],
});
