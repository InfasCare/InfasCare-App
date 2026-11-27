# Testes do firmware (no PC)
`./run.sh` compila `InfasCare_IoT.ino` com stubs e verifica a lógica de presença (janela deslizante + histerese).
Não substitui o teste no ESP32 real (ver ../docs/PLANO-DE-TESTES.md). `secrets.h` aqui é só um stub.
