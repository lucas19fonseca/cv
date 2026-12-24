// Gestos: movimento contínuo somado aos quadros desenhados. Roda no ritmo da
// tela (60 fps ou mais), enquanto os desenhos trocam só algumas vezes por
// segundo. É o que tira o ar de slideshow do personagem.
//
// Cada gesto recebe:
//   t     = segundos desde que a animação começou
//   p     = progresso de 0 a 1 (animações de tiro único)
//   fase  = posição no ciclo, de 0 a 1 (loops)
//   ritmo = 0 parado ... 1 velocidade cheia (só importa andando/correndo)
//
// e devolve só o que muda em relação ao repouso:
//   x, y   = deslocamento em fração do tamanho (y negativo sobe)
//   sx, sy = escala, a partir dos pés
//   rot    = inclinação em graus (positivo = pra frente, pro lado que ele olha)
//
// Todo gesto precisa começar em repouso. O que sobrar dele no fim o motor
// desfaz aos poucos durante a troca de animação.

const limitar = (u) => Math.min(1, Math.max(0, u));

// Acelera no começo e freia no fim (0 -> 1).
export const suave = (u) => {
  const c = limitar(u);
  return c * c * (3 - 2 * c);
};

const onda = (t, periodo) => Math.sin((2 * Math.PI * t) / periodo);
// Sobe, segura e desce: 0 -> 1 -> 0. `borda` = fração gasta subindo/descendo.
const janela = (p, borda) => suave(p / borda) * suave((1 - p) / borda);
// Um "tranco" macio entre `de` e `ate`.
const pulso = (p, de, ate) =>
  Math.sin(Math.PI * limitar((p - de) / (ate - de))) ** 2;
// Arco de um pulo entre `de` e `ate` (0 no chão, 1 no ponto mais alto).
const arco = (p, de, ate) => {
  const u = limitar((p - de) / (ate - de));
  return 4 * u * (1 - u);
};

export const respirar = ({ t }) => ({
  sy: 1 + 0.018 * onda(t, 3.2),
  sx: 1 - 0.008 * onda(t, 3.2),
  rot: 0.5 * onda(t, 6.4),
});

export const pensar = ({ t }) => ({
  sy: 1 + 0.012 * onda(t, 2.8),
  rot: 1.3 * onda(t, 3.6),
});

export const trabalhar = ({ t }) => ({
  sy: 1 + 0.012 * onda(t, 0.8),
  rot: 0.7 * onda(t, 2.6),
});

// O corpo sobe quando as pernas se cruzam e desce quando o pé toca o chão.
export const andar = ({ fase, ritmo }) => ({
  y: -0.011 * (1 - Math.cos(4 * Math.PI * (fase - 1 / 6))) * ritmo,
  rot: (2 + 1.2 * Math.sin(2 * Math.PI * fase)) * ritmo,
});

export const correr = ({ fase, ritmo }) => {
  const salto = Math.abs(Math.sin(2 * Math.PI * fase));
  return {
    y: -0.05 * salto * ritmo,
    sy: 1 + (0.05 * salto - 0.025) * ritmo,
    sx: 1 - (0.03 * salto - 0.015) * ritmo,
    rot: 6 * ritmo,
  };
};

// Agacha pegando impulso, estica ao subir, amassa ao cair e se recompõe.
export const pular = ({ p }) => ({
  y: -0.24 * arco(p, 0.3, 0.8),
  sy:
    1 -
    0.09 * pulso(p, 0, 0.32) +
    0.08 * pulso(p, 0.28, 0.58) -
    0.12 * pulso(p, 0.76, 1),
  sx:
    1 +
    0.05 * pulso(p, 0, 0.32) -
    0.04 * pulso(p, 0.28, 0.58) +
    0.07 * pulso(p, 0.76, 1),
});

export const acenar = ({ t, p }) => ({
  rot: 4 * onda(t, 0.5) * janela(p, 0.2),
});

export const comemorar = ({ p }) => ({
  y: -0.1 * (arco(p, 0.22, 0.5) + arco(p, 0.5, 0.78)),
  sy:
    1 -
    0.06 * pulso(p, 0.08, 0.26) -
    0.06 * pulso(p, 0.44, 0.56) -
    0.06 * pulso(p, 0.74, 0.92),
});

export const assustar = ({ p }) => ({
  y: -0.12 * arco(p, 0.08, 0.42),
  sy: 1 + 0.08 * pulso(p, 0, 0.3) - 0.07 * pulso(p, 0.38, 0.62),
  sx: 1 - 0.04 * pulso(p, 0, 0.3) + 0.04 * pulso(p, 0.38, 0.62),
});

export const murchar = ({ t, p }) => ({
  sy: 1 - 0.03 * janela(p, 0.3),
  rot: (2 + 0.8 * onda(t, 0.9)) * janela(p, 0.3),
});

export const bufar = ({ t, p }) => ({
  x: 0.008 * onda(t, 0.12) * janela(p, 0.35),
  sy: 1 + 0.02 * janela(p, 0.3),
});

export const bebericar = ({ p }) => ({ rot: -4 * janela(p, 0.4) });

export const cochilar = ({ t, p }) => ({
  sy: 1 + 0.03 * onda(t, 1.5) * janela(p, 0.25),
});
