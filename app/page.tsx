import ListaEspera from "./ListaEspera";
const WHATS = "https://wa.me/14074089712?text=" + encodeURIComponent("Olá! Quero saber mais sobre o xgringo.");

const PASSOS = [
  { n: "01", t: "Encontra", p: "O xgringo estuda a sua empresa e procura, em fontes públicas e autorizadas, pessoas e empresas com sinais de que podem comprar de você." },
  { n: "02", t: "Aborda", p: "Prepara a mensagem certa para cada oportunidade, no idioma e no canal permitido, e só envia o que você liberou." },
  { n: "03", t: "Acompanha", p: "Faz o follow-up, retoma clientes parados, pede indicações e avisa você quando alguém quer conversar ou marcar reunião." },
];

const KPIS = [
  ["128", "Oportunidades"], ["74", "Prospects"], ["21", "Respostas"], ["9", "Reuniões"],
  ["5", "Propostas"], ["2", "Vendas confirmadas"],
];

const EQUIPE = [
  ["Inteligência comercial", "Aprende o seu produto, preço, diferenciais e cliente ideal."],
  ["Radar", "Encontra oportunidades e explica por que cada uma é relevante."],
  ["Prospecção ativa", "Qualifica e prepara a primeira abordagem."],
  ["Reativação", "Retoma leads e clientes que ficaram parados."],
  ["Follow-up", "Cumpre cada retorno no prazo, sem esquecer ninguém."],
  ["Conversão", "Apoia propostas, objeções e fechamento."],
  ["Indicações", "Pede e acompanha indicações de clientes satisfeitos."],
  ["Marketing", "Cria conteúdo e campanhas de apoio."],
  ["Performance", "Mede o que funciona e ajusta a estratégia."],
];

const PLANOS = [
  { nome: "Start", para: "Para uma empresa pequena, em um país.", itens: ["Reativação e follow-up", "Prospecção por e-mail", "Você aprova cada ação"] },
  { nome: "Growth", para: "Para empresas com equipe de vendas.", itens: ["Tudo do Start", "Radar de oportunidades", "Mais canais e painel de performance"], destaque: true },
  { nome: "Global", para: "Para operações em vários países.", itens: ["Tudo do Growth", "Vários idiomas, moedas e territórios", "Autonomia controlada por regras"] },
];

const FAQ = [
  ["O xgringo promete vendas?", "Não. Ele amplia a sua capacidade comercial e mede cada etapa: oportunidades, respostas, reuniões, propostas e vendas confirmadas. O resultado depende do seu produto, do seu mercado e da sua oferta."],
  ["Ele envia mensagens sozinho?", "Só se você permitir. Você começa no modo assistido, em que nada sai sem a sua aprovação, e libera mais autonomia por canal, com limites de contatos e de gasto."],
  ["De onde vêm as oportunidades?", "De fontes públicas e autorizadas, por meio de APIs oficiais. Um sinal de interesse não é uma compra confirmada, e o xgringo mostra a origem de cada oportunidade."],
  ["E a privacidade e as leis de mensagens?", "O xgringo foi desenhado com descadastro, registro de origem do contato e trilha de auditoria, pensando em LGPD, GDPR, CAN-SPAM e TCPA. Cada empresa continua responsável pelo uso que faz dos contatos."],
  ["Quanto custa?", "Os preços dos planos Start, Growth e Global serão definidos pelo consumo real medido. Fale com a gente para entrar na lista de espera."],
];

export default function Home() {
  return (
    <main>
      <div className="wrap">
        <header className="nav">
          <a href="#" className="logo"><b>x</b>gringo</a>
          <a className="btn small" href={WHATS}>Falar com a gente</a>
        </header>

        <div className="hero">
          <p className="eyebrow">Equipe comercial de IA</p>
          <h1>Sua nova equipe comercial.</h1>
          <p className="lead">Venda mais. Prospecte ativamente. Alcance novos mercados. O xgringo encontra, aborda e acompanha oportunidades, e você decide o que sai.</p>
          <div className="cta">
            <a className="btn" href="#espera">Entrar na lista de espera</a>
            <a className="btn ghost" href="#como">Como funciona</a>
          </div>
        </div>
      </div>

      <div className="wrap">
        <section id="como">
          <h2>Três movimentos, uma equipe.</h2>
          <p className="sub">Você conversa só com o xgringo. Por baixo, uma equipe de especialistas divide o trabalho.</p>
          <div className="grid3">
            {PASSOS.map((p) => (
              <div key={p.n} className="card"><span className="num">{p.n}</span><h3>{p.t}</h3><p>{p.p}</p></div>
            ))}
          </div>
        </section>

        <section>
          <h2>Você acompanha tudo em um painel.</h2>
          <p className="sub">Quantas pessoas foram encontradas, contatadas, responderam, aceitaram uma reunião ou compraram. Sem resultados inventados: o painel mostra só o que foi medido.</p>
          <div className="kpis">
            {KPIS.map(([v, r]) => (<div key={r} className="kpi"><b>{v}</b><span>{r}</span></div>))}
          </div>
          <span className="tag">Exemplo ilustrativo, não são resultados reais</span>
        </section>

        <section>
          <h2>Uma equipe de nove especialidades.</h2>
          <p className="sub">Você não precisa gerenciar nenhuma delas. O diretor comercial do xgringo conhece a sua empresa, define a estratégia e coordena o trabalho.</p>
          <div className="grid3">
            {EQUIPE.map(([t, p]) => (<div key={t} className="card"><h3>{t}</h3><p>{p}</p></div>))}
          </div>
        </section>

        <section>
          <h2>Você no controle.</h2>
          <ul className="list">
            <li>Modo assistido, semiautônomo ou autônomo controlado, por canal.</li>
            <li>Limites de contatos e de gasto, definidos por você.</li>
            <li>Botão de parada geral e registro de tudo o que foi feito.</li>
            <li>Descadastro e lista de bloqueio em todos os canais.</li>
            <li>Dados de cada empresa isolados dos de qualquer outra.</li>
          </ul>
        </section>

        <section className="plans">
          <h2>Planos por capacidade comercial.</h2>
          <p className="sub">Você contrata quanto trabalho a equipe pode fazer por mês, não um número de agentes. Preços em breve.</p>
          <div className="grid3">
            {PLANOS.map((p) => (
              <div key={p.nome} className={p.destaque ? "card main" : "card"}>
                <h3>xgringo {p.nome}</h3>
                <p>{p.para}</p>
                <ul className="list">{p.itens.map((i) => <li key={i}>{i}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="faq">
          <h2>Perguntas frequentes.</h2>
          <div style={{ marginTop: 18 }}>
            {FAQ.map(([q, a]) => (<details key={q}><summary>{q}</summary><p>{a}</p></details>))}
          </div>
        </section>

        <section style={{ borderTop: "none" }}>
          <div className="final">
            <h2>Comece pela lista de espera.</h2>
            <p>Estamos abrindo o xgringo para as primeiras empresas.</p>
            <div id="espera"><ListaEspera /></div>
            <p style={{ marginTop: 18, fontSize: 14 }}>Prefere conversar? <a href={WHATS} style={{ textDecoration: "underline" }}>Fale com a gente no WhatsApp</a>.</p>
          </div>
        </section>

        <footer>
          <span><b style={{ color: "var(--ink)" }}>xgringo</b> · uma equipe comercial que trabalha com o seu controle.</span>
          <span>© 2026</span>
        </footer>
      </div>
    </main>
  );
}
