import type { Lang } from "@/state/session";
type LocalizedText = Record<Lang, string>;

interface Topic {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  date: LocalizedText;
  short: LocalizedText;
  sections: { heading: LocalizedText; body: LocalizedText }[];
  fact: LocalizedText;
}

export const intro = {
  back: { pt: "Voltar", en: "Back" },
  pageTitle: { pt: "Cultura e História", en: "Culture & History" },
  heroTitle: {
    pt: "Descobre a Rica História de Moçambique",
    en: "Discover Mozambique's Rich History",
  },
  heroDescription: {
    pt: "Heróis, ritmos e palavras que moldaram a identidade de um povo que olha o futuro sem esquecer o passado.",
    en: "Heroes, rhythms and words that shaped the identity of a people who look to the future without forgetting the past.",
  },
  topicsCount: { pt: "6 Tópicos Históricos", en: "6 Historical Topics" },
  culturalHeritage: { pt: "Património Cultural", en: "Cultural Heritage" },
  learnMore: { pt: "Saber Mais", en: "Learn More" },
  didYouKnow: { pt: "Sabia que...", en: "Did you know..." },
  heritageFooter: {
    pt: "Património Cultural de Moçambique",
    en: "Cultural Heritage of Mozambique",
  },
  close: { pt: "Fechar", en: "Close" },
  mozambique: { pt: "Moçambique", en: "Mozambique" },
} satisfies Record<string, LocalizedText>;

export const TOPICS: Topic[] = [
  {
    id: "independencia",
    title: { pt: "Independência", en: "Independence" },
    subtitle: { pt: "Nascimento de uma nação", en: "Birth of a nation" },
    date: { pt: "25 de Junho de 1975", en: "25 June 1975" },
    short: {
      pt: "O dia em que Moçambique conquistou a sua liberdade após séculos de colonização portuguesa.",
      en: "The day Mozambique won its freedom after centuries of Portuguese colonisation.",
    },
    sections: [
      {
        heading: { pt: "Contexto Histórico", en: "Historical Context" },
        body: {
          pt: "Após mais de 470 anos sob domínio português, Moçambique conquistou a independência a 25 de Junho de 1975, dia que hoje é celebrado como feriado nacional.",
          en: "After more than 470 years under Portuguese rule, Mozambique gained independence on 25 June 1975, a date now celebrated as a national holiday.",
        },
      },
      {
        heading: { pt: "A Luta Armada", en: "The Armed Struggle" },
        body: {
          pt: "A Frente de Libertação de Moçambique (FRELIMO) iniciou em 1964 uma luta armada de quase 10 anos contra o regime colonial, mobilizando comunidades em todo o território.",
          en: "The Mozambique Liberation Front (FRELIMO) began an armed struggle against the colonial regime in 1964 that lasted nearly 10 years, mobilising communities across the country.",
        },
      },
      {
        heading: { pt: "Acordo de Lusaka", en: "Lusaka Accord" },
        body: {
          pt: "Após a Revolução dos Cravos em Portugal (1974), o Acordo de Lusaka selou o caminho para a independência reconhecida internacionalmente.",
          en: "After Portugal's Carnation Revolution in 1974, the Lusaka Accord paved the way for internationally recognised independence.",
        },
      },
      {
        heading: { pt: "Os Primeiros Anos", en: "The Early Years" },
        body: {
          pt: "O novo país enfrentou desafios enormes — economia em colapso, êxodo de quadros qualificados e, pouco depois, uma guerra civil que durou 16 anos.",
          en: "The new country faced enormous challenges — an economy in collapse, an exodus of skilled professionals and, soon afterwards, a civil war that lasted 16 years.",
        },
      },
    ],
    fact: {
      pt: "A bandeira de Moçambique é a única no mundo que contém uma arma moderna — um AK-47 — símbolo da defesa da liberdade conquistada.",
      en: "Mozambique's flag is the only one in the world to feature a modern weapon — an AK-47 — symbolising the defence of its hard-won freedom.",
    },
  },
  {
    id: "samora",
    title: { pt: "Samora Machel", en: "Samora Machel" },
    subtitle: { pt: "O primeiro Presidente", en: "The first President" },
    date: { pt: "1933 – 1986", en: "1933–1986" },
    short: {
      pt: "Líder revolucionário, primeiro Presidente de Moçambique independente e símbolo africano de luta.",
      en: "Revolutionary leader, first President of independent Mozambique and an African symbol of struggle.",
    },
    sections: [
      {
        heading: { pt: "Origem e Formação", en: "Origins and Education" },
        body: {
          pt: "Nascido em Gaza em 1933, formou-se enfermeiro e cedo se envolveu nos movimentos de libertação africanos.",
          en: "Born in Gaza in 1933, he trained as a nurse and became involved in African liberation movements at an early age.",
        },
      },
      {
        heading: { pt: "Líder da FRELIMO", en: "Leader of FRELIMO" },
        body: {
          pt: "Assumiu a liderança da FRELIMO em 1970 após a morte de Eduardo Mondlane e conduziu o movimento até à independência.",
          en: "He assumed leadership of FRELIMO in 1970 after Eduardo Mondlane's death and led the movement to independence.",
        },
      },
      {
        heading: { pt: "Presidência", en: "Presidency" },
        body: {
          pt: "Como Presidente (1975–1986) promoveu a alfabetização, saúde pública e a construção de uma identidade nacional moçambicana.",
          en: "As President (1975–1986), he promoted literacy, public health and the building of a Mozambican national identity.",
        },
      },
      {
        heading: { pt: "Morte Trágica", en: "Tragic Death" },
        body: {
          pt: "Morreu a 19 de Outubro de 1986 num desastre aéreo em Mbuzini, África do Sul — cujas circunstâncias permanecem polémicas.",
          en: "He died on 19 October 1986 in a plane crash in Mbuzini, South Africa — the circumstances of which remain controversial.",
        },
      },
    ],
    fact: {
      pt: "A sua viúva, Graça Machel, é a única mulher na história a ter sido primeira-dama de dois países: Moçambique e África do Sul (casada com Nelson Mandela).",
      en: "His widow, Graça Machel, is the only woman in history to have been first lady of two countries: Mozambique and South Africa, where she was married to Nelson Mandela.",
    },
  },
  {
    id: "frelimo",
    title: { pt: "FRELIMO", en: "FRELIMO" },
    subtitle: { pt: "Frente de Libertação", en: "Liberation Front" },
    date: { pt: "Fundada a 25 de Junho de 1962", en: "Founded on 25 June 1962" },
    short: {
      pt: "Movimento que uniu os moçambicanos na luta pela independência e que hoje é o partido no poder.",
      en: "The movement that united Mozambicans in the struggle for independence and is now the country's governing party.",
    },
    sections: [
      {
        heading: { pt: "Fundação em Dar-es-Salaam", en: "Founded in Dar es Salaam" },
        body: {
          pt: "Fundada na Tanzânia em 1962 pela união de três movimentos nacionalistas, sob a liderança de Eduardo Mondlane.",
          en: "Founded in Tanzania in 1962 through the union of three nationalist movements under the leadership of Eduardo Mondlane.",
        },
      },
      {
        heading: { pt: "Luta Armada", en: "Armed Struggle" },
        body: {
          pt: "Em 25 de Setembro de 1964 iniciou a luta armada em Cabo Delgado, mobilizando combatentes em todo o norte do país.",
          en: "On 25 September 1964, it began the armed struggle in Cabo Delgado, mobilising fighters throughout the north of the country.",
        },
      },
      {
        heading: { pt: "Ideologia", en: "Ideology" },
        body: {
          pt: "Inicialmente de inspiração marxista-leninista, evoluiu para um partido social-democrata após o congresso de 1989.",
          en: "Initially inspired by Marxism-Leninism, it evolved into a social-democratic party after its 1989 congress.",
        },
      },
      {
        heading: { pt: "Era Democrática", en: "Democratic Era" },
        body: {
          pt: "Desde as primeiras eleições multipartidárias em 1994, mantém-se como o principal partido político de Moçambique.",
          en: "Since the first multiparty elections in 1994, it has remained Mozambique's leading political party.",
        },
      },
    ],
    fact: {
      pt: "O dia 25 de Junho — escolhido para proclamar a independência — coincide propositadamente com o aniversário da fundação da FRELIMO.",
      en: "The date of 25 June — chosen for the proclamation of independence — deliberately coincides with the anniversary of FRELIMO's founding.",
    },
  },
  {
    id: "azagaia",
    title: { pt: "Azagaia", en: "Azagaia" },
    subtitle: { pt: "A voz da juventude", en: "The voice of youth" },
    date: { pt: "1977 – 2023", en: "1977–2023" },
    short: {
      pt: "Rapper e ativista que se tornou símbolo da liberdade de expressão e crítica social em Moçambique.",
      en: "Rapper and activist who became a symbol of freedom of expression and social criticism in Mozambique.",
    },
    sections: [
      {
        heading: { pt: "Nome e Origem", en: "Name and Origins" },
        body: {
          pt: "Edson da Luz, nascido em 1984 em Namaacha, adotou o nome artístico Azagaia — uma lança africana — para representar a sua arte.",
          en: "Edson da Luz, born in Namaacha in 1984, adopted the stage name Azagaia — an African spear — to represent his art.",
        },
      },
      {
        heading: { pt: "Música de Intervenção", en: "Protest Music" },
        body: {
          pt: "As suas letras denunciavam corrupção, abuso de poder e injustiça social, tornando-o referência do rap africano.",
          en: "His lyrics denounced corruption, abuse of power and social injustice, making him a leading voice in African rap.",
        },
      },
      {
        heading: { pt: "Censura e Tribunais", en: "Censorship and the Courts" },
        body: {
          pt: "Foi processado várias vezes pelo Estado por causa das suas músicas, ganhando ainda mais admiração popular.",
          en: "He was prosecuted by the state several times because of his music, earning even greater popular admiration.",
        },
      },
      {
        heading: { pt: "Legado", en: "Legacy" },
        body: {
          pt: "Morreu em Março de 2023, deixando um legado de coragem artística que inspira gerações em toda a África lusófona.",
          en: "He died in March 2023, leaving a legacy of artistic courage that inspires generations across Portuguese-speaking Africa.",
        },
      },
    ],
    fact: {
      pt: "A música 'Povo no Poder' tornou-se hino de protesto em Moçambique e foi cantada espontaneamente em manifestações após a sua morte.",
      en: "The song 'Povo no Poder' became a protest anthem in Mozambique and was sung spontaneously at demonstrations after his death.",
    },
  },
  {
    id: "marrabenta",
    title: { pt: "Marrabenta", en: "Marrabenta" },
    subtitle: { pt: "O ritmo do país", en: "The rhythm of the country" },
    date: { pt: "Desde os anos 1950", en: "Since the 1950s" },
    short: {
      pt: "Género musical urbano que define a identidade sonora moçambicana, nascido nos subúrbios de Lourenço Marques.",
      en: "An urban musical genre that defines Mozambique's sound identity, born in the suburbs of Lourenço Marques.",
    },
    sections: [
      {
        heading: { pt: "Origem", en: "Origins" },
        body: {
          pt: "Surgiu nos anos 1950 nos bairros de Lourenço Marques (atual Maputo) com guitarras feitas de bidões de óleo e cordas de bicicleta.",
          en: "It emerged in the 1950s in the neighbourhoods of Lourenço Marques, now Maputo, with guitars made from oil drums and bicycle strings.",
        },
      },
      {
        heading: { pt: "Significado do Nome", en: "Meaning of the Name" },
        body: {
          pt: "Vem do verbo 'rebentar' — porque as cordas das guitarras improvisadas frequentemente rebentavam ao tocar.",
          en: "It comes from the Portuguese verb 'rebentar', meaning to snap, because the strings of the improvised guitars often broke while being played.",
        },
      },
      {
        heading: { pt: "Grandes Nomes", en: "Leading Artists" },
        body: {
          pt: "Fany Mpfumo, Dilon Djindji, Wazimbo e Mingas são lendas que internacionalizaram este género.",
          en: "Fany Mpfumo, Dilon Djindji, Wazimbo and Mingas are legends who brought the genre to international audiences.",
        },
      },
      {
        heading: { pt: "Hoje", en: "Today" },
        body: {
          pt: "A marrabenta continua viva em festivais nacionais e influencia artistas contemporâneos de pop e afro-house.",
          en: "Marrabenta remains alive at national festivals and influences contemporary pop and Afro-house artists.",
        },
      },
    ],
    fact: {
      pt: "A marrabenta foi declarada Património Cultural de Moçambique e influencia ritmos modernos como o pandza e o afro-house moçambicano.",
      en: "Marrabenta has been declared part of Mozambique's Cultural Heritage and influences modern rhythms such as pandza and Mozambican Afro-house.",
    },
  },
  {
    id: "craveirinha",
    title: { pt: "José Craveirinha", en: "José Craveirinha" },
    subtitle: { pt: "Poeta Nacional", en: "National Poet" },
    date: { pt: "1922 – 2003", en: "1922–2003" },
    short: {
      pt: "Considerado o maior poeta moçambicano, foi voz literária da identidade e da resistência cultural.",
      en: "Considered Mozambique's greatest poet, he was a literary voice of identity and cultural resistance.",
    },
    sections: [
      {
        heading: { pt: "Vida", en: "Life" },
        body: {
          pt: "Nasceu em Lourenço Marques em 1922, filho de pai português e mãe ronga, vivendo entre dois mundos que marcaram a sua obra.",
          en: "Born in Lourenço Marques in 1922 to a Portuguese father and a Ronga mother, he lived between two worlds that shaped his work.",
        },
      },
      {
        heading: { pt: "Obra", en: "Work" },
        body: {
          pt: "Publicou 'Xigubo' (1964), 'Karingana ua Karingana' e 'Maria', obras fundamentais da literatura africana de língua portuguesa.",
          en: "He published 'Xigubo' (1964), 'Karingana ua Karingana' and 'Maria', landmark works of Portuguese-language African literature.",
        },
      },
      {
        heading: { pt: "Prisão Colonial", en: "Colonial Imprisonment" },
        body: {
          pt: "Foi preso pela PIDE entre 1965 e 1969 por causa do seu envolvimento na luta pela independência.",
          en: "He was imprisoned by the PIDE between 1965 and 1969 because of his involvement in the struggle for independence.",
        },
      },
      {
        heading: { pt: "Reconhecimento", en: "Recognition" },
        body: {
          pt: "Em 1991 recebeu o Prémio Camões — o primeiro autor africano a conquistar o mais alto galardão da literatura em língua portuguesa.",
          en: "In 1991, he received the Camões Prize — the first African author to win the highest honour in Portuguese-language literature.",
        },
      },
    ],
    fact: {
      pt: "José Craveirinha foi nomeado várias vezes para o Prémio Nobel da Literatura, sendo um dos grandes nomes africanos da poesia mundial.",
      en: "José Craveirinha was nominated several times for the Nobel Prize in Literature and is one of Africa's great names in world poetry.",
    },
  },
];

type L = { pt: string; en: string };
const l = (pt: string, en: string): L => ({ pt, en });

export const QUICK_TIPS: L[] = [
  l("Não beba água da torneira", "Don't drink tap water"),
  l("Cumprimentar é culturalmente importante", "Greeting people is culturally important"),
  l("Negociar preços em mercados é comum", "Bargaining at markets is common"),
  l("Tenha sempre dinheiro vivo", "Always carry cash"),
  l("Protetor solar e repelente são ESSENCIAIS", "Sunscreen and repellent are ESSENTIAL"),
  l("Respeite os horários", "Be mindful of schedules"),
  l("Aprenda 'Bom dia' e 'Obrigado'", "Learn 'Bom dia' and 'Obrigado'"),
  l("Não fotografe sem permissão", "Don't take photos without permission"),
  l("Praias paradisíacas, mas cuidado com o sol", "Paradise beaches, but beware of the sun"),
];

interface SubSection {
  title: L;
  items: L[];
}
interface Category {
  id: string;
  title: L;
  pills: { label: L; value: L }[];
  subs: SubSection[];
}

const same = (s: string) => l(s, s);

/**
 * Emergency numbers stay hidden until they are confirmed with an official source (owner decision,
 * 05/11/2026). Set to true only after that check.
 */
const SHOW_EMERGENCY_NUMBERS = false;
const EMERGENCY_PENDING = l(
  "Em caso de emergência, contacta as autoridades locais ou o teu alojamento. Os números oficiais serão publicados aqui depois de confirmados.",
  "In an emergency, contact the local authorities or your accommodation. The official numbers will be published here once confirmed.",
);

export const CATEGORIES: Category[] = [
  {
    id: "moeda",
    title: l("Moeda e Pagamentos", "Currency and Payments"),
    pills: [
      { label: l("Moeda", "Currency"), value: same("Metical (MZN)") },
      { label: l("Símbolo", "Symbol"), value: same("MT") },
    ],
    subs: [
      {
        title: l("Onde os cartões são aceites", "Where cards are accepted"),
        items: [
          l("Hotéis de gama média/alta", "Mid/high-range hotels"),
          l("Restaurantes em cidades", "City restaurants"),
          l("Supermercados nas capitais", "Supermarkets in provincial capitals"),
          l("Postos de combustível principais", "Main fuel stations"),
        ],
      },
      {
        title: l("Onde trocar dinheiro", "Where to exchange money"),
        items: [
          l("Bancos (BCI, Millennium, Standard Bank)", "Banks (BCI, Millennium, Standard Bank)"),
          l("Casas de câmbio do aeroporto", "Airport exchange offices"),
          l("Cuidado com casas de câmbio informais", "Beware of informal money changers"),
        ],
      },
      {
        title: l("Avisos importantes", "Important warnings"),
        items: [
          l(
            "Tenha sempre cash para mercados e tuk-tuks",
            "Always have cash for markets and tuk-tuks",
          ),
          l("Notas grandes podem ser difíceis de trocar", "Large notes can be hard to change"),
          l("ATMs nem sempre funcionam fora das cidades", "ATMs don't always work outside cities"),
        ],
      },
    ],
  },
  {
    id: "seguranca",
    title: l("Segurança para Turistas", "Safety for Tourists"),
    pills: [{ label: l("Nível", "Level"), value: l("Moderado", "Moderate") }],
    subs: [
      {
        title: l("Boas práticas", "Good practices"),
        items: [
          l("Evite mostrar objetos de valor", "Avoid showing valuables"),
          l("Use táxis recomendados pelo hotel", "Use taxis recommended by your hotel"),
          l("Não ande sozinho à noite", "Don't walk alone at night"),
          l("Mantenha cópias do passaporte", "Keep copies of your passport"),
          l("Evite zonas isoladas", "Avoid isolated areas"),
          l("Confie no instinto", "Trust your instincts"),
        ],
      },
      {
        title: l("Números de emergência", "Emergency numbers"),
        items: SHOW_EMERGENCY_NUMBERS
          ? [
              l("Polícia: 119", "Police: 119"),
              l("Emergência médica: 117", "Medical emergency: 117"),
              l("Bombeiros: 198", "Fire brigade: 198"),
            ]
          : [EMERGENCY_PENDING],
      },
      {
        title: l("Cuidados especiais", "Special care"),
        items: [
          l(
            "Cabo Delgado: verificar segurança antes de viajar",
            "Cabo Delgado: check safety before travelling",
          ),
          l("Estradas à noite: evitar", "Roads at night: avoid"),
          l("Praias isoladas: pergunte a moradores", "Isolated beaches: ask locals"),
        ],
      },
    ],
  },
  {
    id: "transporte",
    title: l("Transporte", "Transport"),
    pills: [
      { label: l("Condução", "Driving"), value: l("Lado direito", "Right-hand side") },
      { label: l("Carta", "Licence"), value: l("Internacional", "International") },
      { label: l("Estradas", "Roads"), value: l("Variáveis", "Variable") },
    ],
    subs: [
      {
        title: l("Tipos de transporte", "Types of transport"),
        items: [
          l("Chapas (mini-bus, barato)", "Chapas (minibus, cheap)"),
          l("Táxis (negociar preço antes)", "Taxis (agree the price first)"),
          l("Rent-a-car com 4x4 recomendado", "Car rental, 4x4 recommended"),
          l("Voos LAM entre províncias", "LAM flights between provinces"),
        ],
      },
      {
        title: l("Aeroportos principais", "Main airports"),
        items: [
          same("Maputo (MPM)"),
          same("Beira (BEW)"),
          same("Nampula (APL)"),
          same("Vilankulo (VNX)"),
        ],
      },
      {
        title: l("Dicas", "Tips"),
        items: [
          l("Combustível pode escassear no interior", "Fuel can be scarce inland"),
          l("Use GPS offline (a rede falha)", "Use offline GPS (signal drops)"),
          l("Estradas EN1 e EN6 são as principais", "EN1 and EN6 are the main roads"),
        ],
      },
    ],
  },
  {
    id: "clima",
    title: l("Clima e Melhor Época", "Climate and Best Season"),
    pills: [
      { label: l("Temperatura", "Temperature"), value: same("25–32 °C") },
      { label: l("Melhor época", "Best season"), value: l("Mai–Out", "May–Oct") },
      { label: l("Evitar", "Avoid"), value: l("Jan–Mar", "Jan–Mar") },
    ],
    subs: [
      {
        title: l("Estação seca (Abr–Out)", "Dry season (Apr–Oct)"),
        items: [
          l("Dias soalheiros", "Sunny days"),
          l("Temperaturas amenas", "Mild temperatures"),
          l("Ideal para safari e praia", "Ideal for safari and beach"),
          l("Mar calmo para mergulho", "Calm sea for diving"),
        ],
      },
      {
        title: l("Estação chuvosa (Nov–Mar)", "Rainy season (Nov–Mar)"),
        items: [
          l("Chuvas curtas e fortes", "Short, heavy rains"),
          l("Vegetação verdejante", "Lush vegetation"),
          l("Risco de ciclones (Jan–Mar)", "Cyclone risk (Jan–Mar)"),
          l("Algumas estradas intransitáveis", "Some roads impassable"),
        ],
      },
      {
        title: l("Quando visitar", "When to visit"),
        items: [
          l("Praia: Junho a Outubro", "Beach: June to October"),
          l("Safari: Julho a Setembro", "Safari: July to September"),
          l("Mergulho com manta: Agosto a Outubro", "Manta ray diving: August to October"),
        ],
      },
    ],
  },
  {
    id: "cultura",
    title: l("Cultura e Etiqueta Local", "Culture and Local Etiquette"),
    pills: [
      { label: l("Língua oficial", "Official language"), value: l("Português", "Portuguese") },
      { label: l("Locais", "Local"), value: l("40+ línguas", "40+ languages") },
      { label: l("Religião", "Religion"), value: l("Maior parte cristã", "Mostly Christian") },
    ],
    subs: [
      {
        title: l("Cumprimentos", "Greetings"),
        items: [
          l("Aperto de mão firme é comum", "A firm handshake is common"),
          l("Em zonas rurais, dois apertos seguidos", "In rural areas, two handshakes in a row"),
          l("Cumprimentar é sinal de respeito", "Greeting is a sign of respect"),
        ],
      },
      {
        title: l("Fotografias", "Photography"),
        items: [
          l("SEMPRE peça permissão", "ALWAYS ask permission"),
          l("Não fotografe edifícios oficiais", "Don't photograph official buildings"),
          l("Ofereça uma cópia se puder", "Offer a copy if you can"),
        ],
      },
      {
        title: l("Vestuário", "Clothing"),
        items: [
          l("Roupa modesta em zonas rurais", "Modest clothing in rural areas"),
          l("Biquíni só na praia ou piscina", "Bikinis only at the beach or pool"),
          l("Cabeça coberta em mesquitas", "Head covered in mosques"),
        ],
      },
      {
        title: l("Respeito por comunidades", "Respect for communities"),
        items: [
          l("Cumprimente o chefe local em aldeias", "Greet the local chief in villages"),
          l("Aceite hospitalidade com humildade", "Accept hospitality with humility"),
          l("Apoie negócios locais", "Support local businesses"),
        ],
      },
    ],
  },
  {
    id: "gastronomia",
    title: l("Gastronomia Típica", "Typical Cuisine"),
    pills: [
      {
        label: l("Prato nacional", "National dish"),
        value: l("Matapa com Xima", "Matapa with Xima"),
      },
      { label: l("Forte", "Speciality"), value: l("Frutos do mar", "Seafood") },
      { label: l("Tempero", "Seasoning"), value: same("Piri-Piri") },
    ],
    subs: [
      {
        title: l("Pratos imperdíveis", "Must-try dishes"),
        items: [
          l("Matapa (folhas de mandioca)", "Matapa (cassava leaves)"),
          l("Xima (massa de milho)", "Xima (maize porridge)"),
          l("Caril de caranguejo", "Crab curry"),
          l("Frango à zambeziana", "Zambezian-style chicken"),
          l("Camarão LM ao Piri-Piri", "LM prawns with Piri-Piri"),
          l("Galinha à cafreal", "Galinha à cafreal (grilled chicken)"),
        ],
      },
      {
        title: l("Ingredientes locais", "Local ingredients"),
        items: [
          l("Coco", "Coconut"),
          l("Amendoim", "Peanuts"),
          l("Mandioca", "Cassava"),
          l("Milho", "Maize"),
          l("Peixe e marisco fresco", "Fresh fish and seafood"),
        ],
      },
      {
        title: l("Bebidas típicas", "Typical drinks"),
        items: [
          l("Tipo-Tinto (vinho de caju)", "Tipo-Tinto (cashew wine)"),
          l("2M e Laurentina (cervejas)", "2M and Laurentina (beers)"),
          l("Sumo de tamarindo", "Tamarind juice"),
          l("Chá de jamba", "Jamba tea"),
        ],
      },
    ],
  },
  {
    id: "linguagem",
    title: l("Frases Básicas em Português", "Basic Portuguese Phrases"),
    pills: [
      { label: l("Oficial", "Official"), value: l("Português", "Portuguese") },
      { label: l("Dificuldade", "Difficulty"), value: l("Moderada", "Moderate") },
      { label: l("Inglês", "English"), value: l("Zonas turísticas", "Tourist areas") },
    ],
    subs: [
      {
        title: l("Cumprimentos", "Greetings"),
        items: [
          same("Bom dia – Good morning"),
          same("Boa tarde – Good afternoon"),
          same("Olá – Hello"),
          same("Adeus – Goodbye"),
        ],
      },
      {
        title: l("Expressões úteis", "Useful expressions"),
        items: [
          same("Obrigado / Obrigada – Thank you"),
          same("Por favor – Please"),
          same("Desculpe – Sorry"),
          same("Sim / Não – Yes / No"),
        ],
      },
      {
        title: l("Perguntas essenciais", "Essential questions"),
        items: [
          same("Quanto custa? – How much?"),
          same("Onde é...? – Where is...?"),
          same("Fala inglês? – Do you speak English?"),
        ],
      },
      {
        title: l("No restaurante", "At the restaurant"),
        items: [
          same("A conta, por favor – The bill, please"),
          same("Está delicioso – It's delicious"),
          same("Sem piri-piri – Without chili"),
        ],
      },
    ],
  },
  {
    id: "internet",
    title: l("Internet e Comunicação", "Internet and Communication"),
    pills: [
      { label: l("Cobertura", "Coverage"), value: l("Boa nas cidades", "Good in cities") },
      { label: l("Rede", "Network"), value: same("3G / 4G") },
      { label: same("WiFi"), value: l("Hotéis e cafés", "Hotels and cafés") },
    ],
    subs: [
      {
        title: l("Operadoras", "Operators"),
        items: [
          l("Vodacom (a mais usada)", "Vodacom (most used)"),
          l("Movitel (boa no interior)", "Movitel (good inland)"),
          l("Tmcel (estatal)", "Tmcel (state-owned)"),
        ],
      },
      {
        title: l("Como comprar SIM", "How to buy a SIM"),
        items: [
          l("Loja oficial com passaporte", "Official store with passport"),
          l("Necessário registo (carta + foto)", "Registration required (ID + photo)"),
          l("Aeroporto tem balcões", "The airport has counters"),
        ],
      },
      {
        title: l("Preços aproximados", "Approximate prices"),
        items: [
          same("SIM: 50 MT (~$0.80)"),
          l("1 GB de dados: ~150 MT", "1 GB of data: ~150 MT"),
          l("Pacote semanal: ~300 MT", "Weekly bundle: ~300 MT"),
        ],
      },
      {
        title: l("Cobertura por região", "Coverage by region"),
        items: [
          l("Maputo: excelente 4G", "Maputo: excellent 4G"),
          l("Cidades médias: 3G estável", "Mid-sized cities: stable 3G"),
          l("Interior: limitada", "Inland: limited"),
        ],
      },
      {
        title: l("Dicas", "Tips"),
        items: [
          l("Baixe mapas offline", "Download offline maps"),
          l("Use WhatsApp para chamadas", "Use WhatsApp for calls"),
          l("Tenha dois SIMs em viagens longas", "Carry two SIMs on long trips"),
        ],
      },
    ],
  },
  {
    id: "sustentavel",
    title: l("Turismo Sustentável", "Sustainable Tourism"),
    pills: [
      { label: l("Princípio", "Principle"), value: l("Respeito", "Respect") },
      {
        label: l("Local", "Local"),
        value: l("Gasto que fica nas comunidades", "Spending that stays local"),
      },
      { label: l("Visão", "Vision"), value: l("Turismo regenerativo", "Regenerative tourism") },
    ],
    subs: [
      {
        title: l("Apoie negócios locais", "Support local businesses"),
        items: [
          l("Compre artesanato direto a artesãos", "Buy crafts directly from artisans"),
          l("Coma em barracas locais", "Eat at local stalls"),
          l("Use guias da comunidade", "Use community guides"),
        ],
      },
      {
        title: l("Respeite a natureza", "Respect nature"),
        items: [
          l("Não toque em corais", "Don't touch corals"),
          l("Não compre conchas ou marfim", "Don't buy shells or ivory"),
          l("Leve o seu lixo de volta", "Take your rubbish back with you"),
        ],
      },
      {
        title: l("Respeite tradições", "Respect traditions"),
        items: [
          l("Vista-se modestamente em aldeias", "Dress modestly in villages"),
          l("Peça permissão para fotos", "Ask permission for photos"),
          l("Aceite hospitalidade com gratidão", "Accept hospitality with gratitude"),
        ],
      },
      {
        title: l("Reduza a pegada ecológica", "Reduce your footprint"),
        items: [
          l("Garrafa reutilizável + filtros", "Reusable bottle + filters"),
          l("Evite plásticos descartáveis", "Avoid single-use plastics"),
          l("Compense as emissões do voo", "Offset your flight emissions"),
        ],
      },
      {
        title: l("Como o hub ajuda", "How the hub helps"),
        items: [
          l("Conecta-te a guias certificados", "Connects you with certified guides"),
          l("Mostra impacto em tempo real", "Shows impact in real time"),
          l("Apoia projetos comunitários", "Supports community projects"),
        ],
      },
    ],
  },
];
