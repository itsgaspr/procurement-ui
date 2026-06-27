import { useState, useCallback } from "react";

export default function useMessage(timeout = 4000) {
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState("");

  const mostrarMensagem = useCallback((texto, tipo) => {
    setMensagem(texto);
    setTipoMensagem(tipo);
    setTimeout(() => {
      setMensagem("");
      setTipoMensagem("");
    }, timeout);
  }, [timeout]);

  const limparMensagem = useCallback(() => {
    setMensagem("");
    setTipoMensagem("");
  }, []);

  return { mensagem, tipoMensagem, mostrarMensagem, limparMensagem };
}
