import { useEffect, useRef } from "react";
import { criarMotor } from "./motor";

/**
 * Personagem animado. O React só diz QUAL animação tocar; quem desenha cada
 * quadro é o motor.js, direto no canvas, sem re-renderizar componente.
 *
 * props:
 *  - nome:      chave em ANIMS (ex.: "idle", "wave", "typing")
 *  - playId:    muda a cada pedido; repete uma animação de tiro único
 *  - size:      tamanho em px do quadro exibido
 *  - ritmoRef:  ref com 0..1, a velocidade das pernas durante o passeio
 *  - onDone:    chamado quando uma animação de tiro único termina
 */
export default function Sprite({
  nome = "idle",
  playId = 0,
  size = 120,
  ritmoRef,
  onDone,
  className = "",
}) {
  const telaRef = useRef(null);
  const motorRef = useRef(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const motor = criarMotor(telaRef.current, {
      tamanho: size,
      ritmoRef,
      aoTerminar: () => onDoneRef.current?.(),
    });
    motorRef.current = motor;
    let raf = requestAnimationFrame(function passo(ts) {
      motor.quadro(ts);
      raf = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(raf);
  }, [size, ritmoRef]);

  // size e ritmoRef entram aqui porque, se mudarem, o motor novo começa vazio
  useEffect(() => {
    motorRef.current.tocar(nome);
  }, [nome, playId, size, ritmoRef]);

  return (
    <div className={className} aria-hidden="true" style={{ width: size, height: size }}>
      <canvas
        ref={telaRef}
        style={{
          display: "block",
          width: size,
          height: size,
          transformOrigin: "50% 96%", // os pés: tudo balança a partir do chão
          willChange: "transform",
        }}
      />
    </div>
  );
}
