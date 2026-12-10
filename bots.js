// Configuração da Cidade dos Bots.
// Edite este arquivo para colocar os SEUS agentes. Dados de exemplo, nada aqui é real.
//
// Prédios (campo "bld" de cada bot): conteudo, video, pub, cafe, saude, banco, pref (prefeitura), hq (sede, sem moradores).
// Status do bot: "trabalhando" | "precisa" | "ocioso" | "erro".
// Um bot com "asks" (pedidos de aprovação) vira "precisa" até você aprovar ou recusar na tela.
window.CIDADE_CONFIG = {
  titulo: "Cidade dos Bots",
  destaque: "de exemplo",
  subtitulo: "Dados de exemplo · animação ilustrativa",
  handle: "@leorusso.ia",
  snapshot: "exemplo",
  rodape:
    "Dados de exemplo, edite o bots.js para colocar os seus agentes. Táxis, passeios e o contador \"em trânsito\" são só animação. Aprovar, Recusar e Novo bot ficam salvos apenas neste navegador, nenhum bot é avisado. Inspirado no GrokBot City do @0xRafy.",
  mensagemSede: "🏢 Sede da empresa. Aqui não mora nenhum bot.",
  chefe: "chief",

  // Nome e ícone de cada prédio (a geometria fica no código)
  predios: {
    conteudo: { nome: "Estúdio de Conteúdo", icone: "📸" },
    hq: { nome: "Sede", icone: "🏢" },
    video: { nome: "Torre de Vídeo", icone: "▶️" },
    pub: { nome: "Central de Publicação", icone: "📡" },
    cafe: { nome: "Café do Conselho", icone: "☕" },
    saude: { nome: "Clube de Saúde", icone: "💪" },
    banco: { nome: "Banco & Contabilidade", icone: "🏦" },
    pref: { nome: "Prefeitura", icone: "🏛️" },
  },

  bots: [
    {
      id: "chief", name: "Chief of Ops", dept: "Chief of Operations · Operações", bld: "pref", icon: "☀️", status: "precisa",
      role: "chefe de operações, recebe os pedidos e distribui para o time",
      activity: "Na Prefeitura esperando você (2 pedidos)",
      task: { title: "Plano de conteúdo da semana", step: 2, total: 3, subs: [
        { t: "Pauta e estratégia definidas", done: true },
        { t: "Publicar o carrossel de sexta (aguarda você)", done: false },
        { t: "Te passar o relatório da semana", done: false },
      ] },
      asks: [
        { id: "chief-post", q: "Posso publicar o carrossel de sexta às 9h?", task: "Plano de conteúdo da semana · etapa 2 de 3" },
        { id: "chief-gasto", q: "Aprovar R$ 49/mês numa ferramenta de agendamento?", task: "Ferramentas do time" },
      ],
      feed: [
        { time: "exemplo", text: "Pergunta na Prefeitura: publicar o carrossel de sexta às 9h?" },
        { time: "exemplo", text: "Pergunta na Prefeitura: aprovar R$ 49/mês numa ferramenta de agendamento?" },
      ],
    },
    {
      id: "pesq", name: "Pesquisador", dept: "Conteúdo", bld: "conteudo", icon: "🔎", status: "trabalhando", role: "pesquisa pautas e referências",
      activity: "Levantando referências para o carrossel de sexta",
      task: { title: "Referências do carrossel de sexta", subs: [{ t: "Levantar 5 referências", done: true }, { t: "Passar para o Estrategista", done: false }] },
    },
    {
      id: "estr", name: "Estrategista", dept: "Conteúdo", bld: "conteudo", icon: "🧭", status: "trabalhando", role: "define estratégia e briefs",
      activity: "Montando o brief do carrossel de sexta",
      task: { title: "Brief do carrossel de sexta", step: 2, total: 3, subs: [{ t: "Ângulo definido", done: true }, { t: "Brief escrito", done: false }, { t: "Revisão sua", done: false }] },
    },
    { id: "red", name: "Redator", dept: "Conteúdo", bld: "conteudo", icon: "✍️", status: "ocioso", role: "escreve legendas e textos" },
    { id: "des", name: "Designer", dept: "Conteúdo", bld: "conteudo", icon: "🎨", status: "ocioso", role: "cria artes e carrosséis" },
    { id: "vid", name: "Editor de Vídeo", dept: "Conteúdo", bld: "conteudo", icon: "🎬", status: "ocioso", role: "edita Reels e Shorts" },
    { id: "rev", name: "Revisor", dept: "Conteúdo", bld: "conteudo", icon: "🧐", status: "ocioso", role: "revisa antes de publicar" },
    { id: "pesq-v", name: "Pesquisador de Vídeo", dept: "YouTube", bld: "video", icon: "🔬", status: "ocioso", role: "pesquisa temas para vídeos" },
    { id: "red-v", name: "Roteirista", dept: "YouTube", bld: "video", icon: "📝", status: "ocioso", role: "escreve roteiros" },
    {
      id: "pub", name: "Publicador", dept: "Publicação", bld: "pub", icon: "📡", status: "trabalhando", role: "agenda e publica posts",
      activity: "Cuidando dos posts agendados da semana",
      task: { title: "Posts agendados", subs: [{ t: "Segunda: Reel + Short agendados", done: true }, { t: "Quinta: Reel + Short agendados", done: true }] },
    },
    { id: "rotinas", name: "Rotinas", dept: "Rotinas · Automação", bld: "pub", icon: "🕒", status: "ocioso", role: "roda as tarefas recorrentes (relatórios, lembretes, monitores)" },
    { id: "fin", name: "Finanças", dept: "Finanças", bld: "banco", icon: "💰", status: "ocioso", role: "finanças pessoais e da empresa" },
    {
      id: "cont", name: "Contabilidade", dept: "Contabilidade", bld: "banco", icon: "🧾", status: "trabalhando", role: "notas fiscais e fechamento do mês",
      activity: "Conferindo as notas do mês",
      task: { title: "Fechamento do mês", subs: [{ t: "Conferir notas emitidas", done: false }, { t: "Separar documentos para o contador", done: false }] },
    },
    { id: "nutri", name: "Nutricionista", dept: "Saúde", bld: "saude", icon: "🥗", status: "ocioso", role: "plano alimentar" },
    { id: "pt", name: "Personal Trainer", dept: "Saúde", bld: "saude", icon: "🏋️", status: "ocioso", role: "treinos" },
    { id: "critico", name: "Conselheiro Crítico", dept: "Conselho", bld: "cafe", icon: "🤔", status: "ocioso", role: "critica decisões antes de você bater o martelo" },
  ],

  entregues: ["Pesquisador entregou 3 ideias de pauta", "Revisor aprovou o carrossel de quinta"],
  agenda: [
    { time: "Seg 8h", text: "Pipeline semanal de conteúdo" },
    { time: "Qua 9h", text: "Monitor de contas de referência" },
    { time: "Sex 9h", text: "Relatório de desempenho da semana" },
    { time: "Dom 9h", text: "Brainstorm semanal de temas" },
  ],
  noticias: [
    "📸 Pesquisador e Estrategista no carrossel de sexta",
    "📡 Publicador cuidando dos posts agendados da semana",
    "🧾 Contabilidade conferindo as notas do mês",
  ],
};
