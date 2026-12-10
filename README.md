# Cidade dos Bots

Um painel visual para acompanhar seus agentes de IA. Cada área da empresa vira um prédio, cada agente é um morador, e tudo que precisa da sua aprovação vira fila na prefeitura.

![Cidade dos Bots](docs/cidade.svg)

Eu tenho 16 agentes de IA trabalhando comigo. O difícil não foi criar, foi acompanhar quem está fazendo o quê e onde cada um depende de uma pessoa. A cidade resolve isso com uma tela só:

- **Prédio por área:** conteúdo, vídeo, publicação, finanças, saúde, conselho.
- **Prefeitura:** o agente que precisa de você vai pra lá e espera. Você abre, vê a tarefa e aprova ou recusa. Nada sai sem o seu ok.
- **Guindaste:** agente novo entra, o guindaste constrói o escritório dele.
- **Status em cores:** trabalhando, precisa de você, ocioso, erro.

![Aprovação na prefeitura](docs/aprovacao.svg)

> Este repositório é a camada visual. Os dados de exemplo ficam em `bots.js`. Aprovar e recusar na tela só marca no seu navegador: para o agente receber a resposta, você liga a tela ao sistema onde seus agentes rodam (veja "Ligar nos seus agentes").

## Como rodar

Sem instalar nada: baixe o repositório e abra o `index.html` no navegador.

Se preferir servir por HTTP:

```bash
python3 -m http.server 8080
# abra http://localhost:8080
```

## Como o meu time de agentes é organizado

A cidade só faz sentido se o time por trás dela for claro. O meu segue um pipeline de conteúdo, com um agente por etapa:

```
pesquisa → estratégia → redação → design → vídeo → revisão → publicação
```

Em volta do pipeline:

- **Chief of Operations:** o agente que eu converso. Ele recebe o pedido, resolve o que é rápido e delega o resto para o especialista certo.
- **Agente de rotinas:** roda o que é recorrente (relatórios, lembretes, monitores). Rotina não fica no agente de conversa.
- **Especialistas de áreas:** finanças, contabilidade, saúde (nutrição e treino), e um conselheiro que critica minhas decisões antes de eu decidir.
- **Humano no controle:** pagamento, envio de e-mail, publicação e qualquer coisa irreversível passam pela prefeitura. O agente prepara, eu aprovo.

Regra que mais ajudou: quanto mais agente você coloca pra rodar, mais precisa enxergar o que cada um está fazendo e onde ele depende de você.

## Como colocar os seus agentes

Tudo que muda fica no `bots.js`:

```js
window.CIDADE_CONFIG = {
  titulo: "Cidade dos Bots",
  destaque: "da minha empresa",
  chefe: "chief",              // id do bot que fica na prefeitura quando precisa de você
  predios: { conteudo: { nome: "Estúdio de Conteúdo", icone: "📸" }, /* ... */ },
  bots: [
    {
      id: "chief", name: "Chief of Ops", dept: "Operações", bld: "pref", icon: "☀️",
      status: "precisa", role: "recebe os pedidos e distribui para o time",
      activity: "Na Prefeitura esperando você",
      asks: [{ id: "chief-post", q: "Posso publicar o carrossel de sexta?", task: "Plano da semana" }],
    },
    { id: "red", name: "Redator", dept: "Conteúdo", bld: "conteudo", icon: "✍️", status: "ocioso", role: "escreve legendas" },
  ],
};
```

- `bld` escolhe o prédio: `conteudo`, `video`, `pub`, `cafe`, `saude`, `banco`, `pref`. O `hq` é a sede e não tem moradores.
- `status`: `trabalhando`, `precisa`, `ocioso` ou `erro`. Bot com `asks` fica como `precisa` até você decidir.
- `task` (opcional): título, etapa atual e subtarefas.
- Precisa de outro prédio ou de outro desenho? Edite `src/app.tsx` e rode `npm install && npm run build` (gera o `cidade.js`).

## Ligar nos seus agentes

A cidade lê o `bots.js`. Então a ligação com os agentes de verdade é: pedir para um agente seu gerar esse arquivo a partir do estado real (o que está rodando, o que está esperando aprovação) e atualizar numa rotina. Para a aprovação voltar para o agente, troque a função `decide` em `src/app.tsx` por uma chamada ao seu sistema (webhook, API, fila).

## Prompt pronto para a sua IA montar a sua versão

Copie, cole na sua IA (a que você já usa para programar ou o seu agente) e troque o que está entre colchetes:

```text
Quero adaptar o projeto "Cidade dos Bots" (https://github.com/leorrusso/cidade-dos-bots) para o meu time de agentes.

Contexto: [descreva o seu negócio em 2 linhas].

Meus agentes: [liste nome, função e área de cada um].
Áreas que viram prédio: [ex.: conteúdo, vendas, financeiro, suporte].
Tarefas que SEMPRE precisam da minha aprovação: [ex.: publicar, pagar, enviar e-mail].

O que fazer:
1. Leia o README e o bots.js do repositório.
2. Reescreva o bots.js com os meus agentes, prédios (nome e ícone), status e pedidos de aprovação de exemplo.
3. Se eu tiver mais áreas do que prédios, ajuste os prédios em src/app.tsx e rode npm run build.
4. Me diga como rodar localmente (abrir o index.html) e o que falta para as aprovações da tela chegarem no meu sistema de agentes.

Regras: não coloque dados reais sensíveis no bots.js (nomes de clientes, e-mails, chaves, links secretos). Se o repositório for público, use só exemplos.
```

## Créditos

Ideia inspirada no GrokBot City do [@0xRafy](https://x.com/0xRafy).

## Licença

MIT. Veja o arquivo [LICENSE](LICENSE).

---

Feito por Leonardo Russo · IA para negócios · [@leorusso.ia](https://www.instagram.com/leorusso.ia) no Instagram
