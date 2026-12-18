import { vgroup } from '../dsl';

export default vgroup({
  id: 'tech',
  title: 'Technology and Science',
  blurb: 'AI, social media, privacy, cybersecurity, innovation and the future of work.',
  topics: [
    {
      id: 'v-ai-digital',
      title: 'Artificial Intelligence and Digital Life',
      level: 'B2',
      blurb: 'Talking about AI, social media, online privacy and digital habits.',
      discuss: ['How has AI changed your work or studies?', 'Do you worry about your online privacy?', 'How much time do you spend on social media, and is it too much?'],
      words: [
        'artificial intelligence|noun|B2|ˌɑːtɪfɪʃl ɪnˈtelɪdʒəns|computer systems that can do tasks that normally need human intelligence|искусственный интеллект|*Artificial intelligence* is changing the way we work.|Banks use *artificial intelligence* to detect fraud.|develop artificial intelligence;AI tools|AI;machine intelligence||n|',
        'automate|verb|B2|ˈɔːtəmeɪt|to make a process work by machine, without people|автоматизировать|Many factory jobs have been *automated*.|We *automated* our invoicing system.|automate a process;fully automated|mechanise||n|',
        'algorithm|noun|B2|ˈælɡərɪðəm|a set of rules a computer follows to solve a problem|алгоритм|Social media *algorithms* decide what we see.|The *algorithm* recommends videos you might like.|search algorithm;recommendation algorithm|||n|',
        'data|noun|B1+|ˈdeɪtə|facts and information, especially stored on a computer|данные|Companies collect huge amounts of *data* about us.|The *data* shows a clear trend.|collect data;personal data;data protection|information||n|✗ datas → ✓ data',
        'privacy|noun|B1+|ˈprɪvəsi|the right to keep your personal life secret|конфиденциальность, частная жизнь|Many apps don’t respect users’ *privacy*.|Check your *privacy* settings regularly.|online privacy;privacy settings;invade privacy|confidentiality||n|',
        'hack|verb|B1+|hæk|to get into someone’s computer system illegally|взламывать|Someone *hacked* my email account.|The bank’s systems were *hacked* last year.|hack into;get hacked|break into||n|',
        'password|noun|B1|ˈpɑːswɜːd|a secret word used to access a system|пароль|Never share your *password* with anyone.|Use a different *password* for each site.|strong password;reset a password|passcode||n|',
        'scam|noun|B2|skæm|a dishonest plan to get money from people|мошенничество, афера|That email is a *scam* — don’t click the link.|Online *scams* are becoming more sophisticated.|online scam;fall for a scam|fraud;con||i|',
        'misinformation|noun|B2|ˌmɪsɪnfəˈmeɪʃn|false or inaccurate information|дезинформация|*Misinformation* spreads quickly on social media.|Fact-checkers fight *misinformation*.|spread misinformation|fake news;disinformation|facts|f|',
        'go viral|phrase|B2|ɡəʊ ˈvaɪrəl|to spread quickly to many people online|стать вирусным|Her video *went viral* overnight.|Funny cat videos often *go viral*.|go viral online|spread rapidly||i|',
        'screen time|noun|B1+|ˈskriːn taɪm|the time spent looking at screens|экранное время|Parents worry about children’s *screen time*.|My phone shows my daily *screen time*.|limit screen time;reduce screen time|||n|',
        'update|verb|B1|ʌpˈdeɪt|to install the newest version of software|обновлять|Remember to *update* your apps regularly.|My laptop *updated* overnight.|update software;automatic update|upgrade||n|',
        'cutting-edge|adjective|B2|ˌkʌtɪŋ ˈedʒ|the newest and most advanced|передовой, новейший|The lab uses *cutting-edge* technology.|They’re working on *cutting-edge* research.|cutting-edge technology;cutting-edge research|state-of-the-art;innovative|outdated|n|',
        'obsolete|adjective|B2|ˈɒbsəliːt|no longer used because something better exists|устаревший|Fax machines are almost *obsolete*.|Some jobs will become *obsolete* because of AI.|become obsolete|outdated;out of date|modern|f|',
        'user-friendly|adjective|B2|ˌjuːzə ˈfrendli|easy to use|удобный для пользователя|The new app is very *user-friendly*.|We need a more *user-friendly* website.|user-friendly interface|intuitive;easy to use|complicated|n|',
        'download|verb|B1|ˌdaʊnˈləʊd|to copy data from the internet to your device|скачивать|You can *download* the app for free.|I *downloaded* the file but can’t open it.|download an app;free download|||n|',
        'cybersecurity|noun|B2|ˌsaɪbəsɪˈkjʊərəti|protecting computers and networks from attacks|кибербезопасность|Companies are spending more on *cybersecurity*.|She works in *cybersecurity*.|improve cybersecurity|online security||f|',
        'digital detox|noun|B2|ˌdɪdʒɪtl ˈdiːtɒks|a period without using digital devices|цифровой детокс|I did a weekend *digital detox* and felt great.|Some hotels offer *digital detox* holidays.|go on a digital detox|||n|',
        'breakthrough|noun|B2|ˈbreɪkθruː|an important new discovery or development|прорыв|Scientists have made a major *breakthrough* in cancer research.|The vaccine was a medical *breakthrough*.|major breakthrough;make a breakthrough|discovery;advance|setback|n|',
        'troubleshoot|verb|B2|ˈtrʌblʃuːt|to find and solve problems in a system|устранять неполадки|IT helped me *troubleshoot* the network issue.|Try to *troubleshoot* the problem before calling support.|troubleshoot a problem|fix;diagnose||n|',
      ],
      g: ['His joke video {went viral|went virus|got viral|made viral} and was seen by millions. # go viral.', 'Don’t click that link — it’s a {scam|scum|scan|scare}. # scam = fraud.', 'Typewriters have become almost {obsolete|absolute|obsessive|obscure}. # obsolete = no longer used.'],
    },
  ],
});
