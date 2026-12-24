// Motor do personagem: desenha os quadros num <canvas> e cria o movimento que
// falta entre eles.
//
// As tiras têm só 4 a 6 desenhos. Pra não parecer slideshow, o motor:
//   1. dissolve um desenho no outro com a cabeça alinhada: ela desliza inteira
//      e só o corpo estica ou encolhe até o chão, sem sobrar "fantasma";
//   2. troca de animação do mesmo jeito, partindo do que está na tela naquele
//      instante (dá pra interromper no meio sem salto);
//   3. soma um gesto contínuo por cima (gestos.js).
import { ANIMS, imagemDe } from "./anims";
import { suave } from "./gestos";

const LADO = 160; // lado de cada quadro na tira
const CABECA = 46; // do topo do cabelo ao queixo, em linhas da tira
const CHAO = 154; // linha dos pés
const REPOUSO = { x: 0, y: 0, sx: 1, sy: 1, rot: 0 };

const criarCanvas = (largura, altura) => {
  const c = document.createElement("canvas");
  c.width = largura;
  c.height = altura;
  return c;
};

// Onde ficam topo da cabeça, pés e centro da cabeça num quadro.
const esqueletoDe = (anim, q) => {
  const cabeca = anim.cabeca ?? LADO / 2;
  return {
    topo: anim.topo[q],
    base: anim.base?.[q] ?? CHAO,
    cabeca: anim.espelhar ? LADO - cabeca : cabeca,
  };
};

const entre = (a, b, k) => ({
  topo: a.topo + (b.topo - a.topo) * k,
  base: a.base + (b.base - a.base) * k,
  cabeca: a.cabeca + (b.cabeca - a.cabeca) * k,
});

/**
 * @param tela        o <canvas> do personagem
 * @param tamanho     lado do personagem em px de CSS
 * @param ritmoRef    ref com 0..1: velocidade das pernas durante o passeio
 * @param aoTerminar  chamado quando uma animação de tiro único acaba
 *
 * Use `tocar(nome)` pra pedir uma animação e chame `quadro(ts)` a cada
 * requestAnimationFrame.
 */
export function criarMotor(tela, { tamanho, ritmoRef, aoTerminar }) {
  const ctx = tela.getContext("2d");
  const fantasma = criarCanvas(1, 1); // cópia do que estava na tela na troca
  const folhas = new Map(); // tiras já na resolução da tela
  const calmo = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  let px = 0; // lado do canvas em pixels reais
  let pedido = null; // animação pedida, esperando a imagem carregar
  let atual = null; // { anim, fase, t, avisou }
  let troca = null; // { esq, pose, t, ms, ini, fim } enquanto uma animação vira outra
  let esq = null; // esqueleto que está na tela agora
  let pose = REPOUSO; // gesto que está na tela agora
  let antes = 0;

  // Acompanha zoom e troca de monitor. Acima de 2x não compensa a memória.
  function ajustarResolucao() {
    const novo = Math.round(tamanho * Math.min(2, window.devicePixelRatio || 1));
    if (novo === px) return;
    px = novo;
    tela.width = tela.height = px;
    folhas.clear();
    troca = null;
  }

  // Tira na resolução da tela. Amplia por um número inteiro sem suavizar e só
  // então reduz: o pixel continua nítido, mas todos ficam do mesmo tamanho.
  function folhaDe(anim) {
    let folha = folhas.get(anim.src);
    if (folha) return folha;
    const img = imagemDe(anim.src);
    const n = anim.topo.length;
    const vezes = Math.ceil(px / LADO);
    let origem = img;
    if (vezes > 1) {
      origem = criarCanvas(n * LADO * vezes, LADO * vezes);
      const o = origem.getContext("2d");
      o.imageSmoothingEnabled = false;
      o.drawImage(img, 0, 0, origem.width, origem.height);
    }
    folha = criarCanvas(n * px, px);
    const f = folha.getContext("2d");
    f.imageSmoothingQuality = "high";
    f.drawImage(origem, 0, 0, folha.width, folha.height);
    folhas.set(anim.src, folha);
    return folha;
  }

  // Desenha um quadro deformado do esqueleto `de` para o esqueleto `para`.
  function desenhar(img, coluna, de, para, alfa, espelhar) {
    if (alfa <= 0) return;
    const e = px / LADO;
    const queixo = Math.round((de.topo + CABECA) * e);
    const queixoTela = Math.round((para.topo + CABECA) * e);
    const pes = Math.round(de.base * e);
    const pesTela = Math.round(para.base * e);
    let x = Math.round((para.cabeca - de.cabeca) * e);
    if (espelhar) {
      ctx.setTransform(-1, 0, 0, 1, px, 0);
      x = -x;
    }
    ctx.globalAlpha = alfa;
    const sx = coluna * px;
    // cabeça: só muda de lugar
    ctx.drawImage(img, sx, 0, px, queixo, x, queixoTela - queixo, px, queixo);
    // corpo: estica ou encolhe do queixo até o chão
    ctx.drawImage(
      img, sx, queixo, px, Math.max(1, pes - queixo),
      x, queixoTela, px, Math.max(1, pesTela - queixoTela)
    );
    if (espelhar) ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function comecar(nome) {
    const anim = ANIMS[nome];
    if (atual) {
      fantasma.width = fantasma.height = px;
      fantasma.getContext("2d").drawImage(tela, 0, 0);
      // quanto mais longe a cabeça viaja, mais tempo a troca leva
      const desce = anim.topo[anim.seq[0]] - esq.topo;
      // Encolher quem está em pé fica natural; esticar quem está sentado ou
      // deitado, não. Então a pose mais baixa só aparece perto do lugar dela:
      // no fim da troca quando ele desce, no começo quando ele sobe.
      const folga = Math.min(0.5, Math.abs(desce) / 70);
      troca = {
        esq, pose, t: 0, ms: 160 + 4 * Math.abs(desce),
        ini: desce > 0 ? folga : 0,
        fim: desce < 0 ? 1 - folga : 1,
      };
    }
    atual = { nome, anim, fase: 0, t: 0, avisou: false };
  }

  function tocar(nome) {
    // já está nesse loop: recomeçar só daria um tranco
    if (!pedido && atual?.nome === nome && atual.anim.loop) return;
    pedido = nome;
  }

  function quadro(agora) {
    // o limite evita um salto ao voltar de outra aba
    const dt = Math.min(100, antes ? agora - antes : 0);
    antes = agora;
    ajustarResolucao();

    if (pedido) {
      const img = imagemDe(ANIMS[pedido].src);
      if (img.complete && img.naturalWidth) {
        comecar(pedido);
        pedido = null;
      }
    }
    if (!atual) return;

    const { anim } = atual;
    const n = anim.seq.length;
    const parado = calmo?.matches;
    const ritmo = anim.passos ? (ritmoRef?.current ?? 1) : 1;
    atual.t += dt / 1000;
    atual.fase += (dt / 1000) * anim.fps * ritmo;
    if (parado) troca = null;

    // --- qual desenho, e quanto já virou o próximo ---
    let pos = anim.loop ? atual.fase % n : Math.min(atual.fase, n - 1e-6);
    // quem prefere menos movimento vê só a pose principal, sem animação
    if (parado) pos = anim.loop ? 0 : Math.floor(n / 2);
    const i = Math.floor(pos);
    const a = anim.seq[i];
    const b = anim.seq[anim.loop ? (i + 1) % n : Math.min(i + 1, n - 1)];
    const m =
      a === b || parado ? 0 : suave((pos - i - 1 + anim.mistura) / anim.mistura);
    const esqA = esqueletoDe(anim, a);
    const esqB = esqueletoDe(anim, b);
    esq = entre(esqA, esqB, m);

    let k = 1; // quanto a troca de animação já andou
    let nova = 1; // quanto a animação nova já aparece
    if (troca) {
      troca.t += dt;
      const u = troca.t / troca.ms;
      k = suave(u);
      nova = suave((u - troca.ini) / (troca.fim - troca.ini));
      esq = entre(troca.esq, esq, k);
    }

    // "lighter" soma as camadas: 40% de uma + 60% da outra dá um personagem
    // 100% opaco (no modo normal ele ficaria meio transparente no meio)
    const folha = folhaDe(anim);
    ctx.clearRect(0, 0, px, px);
    ctx.globalCompositeOperation = "lighter";
    if (troca) desenhar(fantasma, 0, troca.esq, esq, 1 - nova, false);
    desenhar(folha, a, esqA, esq, nova * (1 - m), anim.espelhar);
    desenhar(folha, b, esqB, esq, nova * m, anim.espelhar);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;

    // --- gesto contínuo ---
    const g = { ...REPOUSO };
    if (!parado && anim.gesto) {
      Object.assign(
        g,
        anim.gesto({ t: atual.t, p: Math.min(1, atual.fase / n), fase: pos / n, ritmo })
      );
      if (anim.espelhar) {
        g.x = -g.x;
        g.rot = -g.rot;
      }
    }
    // o resto do gesto anterior se desfaz aos poucos
    if (troca) for (const c in g) g[c] += (troca.pose[c] - REPOUSO[c]) * (1 - k);
    pose = g;
    tela.style.transform =
      `translate(${(g.x * tamanho).toFixed(2)}px, ${(g.y * tamanho).toFixed(2)}px) ` +
      `rotate(${g.rot.toFixed(3)}deg) scale(${g.sx.toFixed(4)}, ${g.sy.toFixed(4)})`;

    if (k >= 1) troca = null;
    if (!anim.loop && atual.fase >= n && !atual.avisou) {
      atual.avisou = true;
      aoTerminar?.();
    }
  }

  return { tocar, quadro };
}
