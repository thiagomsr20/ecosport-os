# EcoSport OS

[English](README.md) · [Abrir demonstração](https://thiagomsr20.github.io/ecosport-os/) · [Pesquisa](vehicles/ford/ecosport/2007/1.6-zetec-rocam-flex/research/) · [Hardware](hardware/) · [Roadmap](ROADMAP.md)

Painel digital complementar para a Ford EcoSport brasileira 2007 1.6 8V Zetec Rocam Flex. O simulador roda em tablet ou computador, sem precisar de carro, conta, scanner ou servidor externo. A interface e o código estão em inglês.

**Versão experimental em simulação.** O veículo ainda não foi inspecionado. Não conecte o protótipo ao carro. Mantenha os instrumentos originais. Pinagem, ECU instalada, protocolo, sinais e proteção elétrica exigem confirmação. Consulte os [critérios de segurança](docs/safety/) antes de qualquer trabalho físico.

![Painel em simulação](assets/screenshots/cockpit-1280.png)

## Como executar

Use Node.js 24 ou superior e pnpm 11.19.0. A primeira instalação baixa dependências da internet.

```sh
git clone https://github.com/thiagomsr20/ecosport-os.git
cd ecosport-os
npm install --global pnpm@11.19.0
pnpm install --frozen-lockfile
pnpm dev
```

Abra o endereço local mostrado pelo Vite, normalmente [localhost:5173](http://localhost:5173/). Para testar o modo offline, rode `pnpm build` e depois `pnpm preview`. Abra a URL local e aguarde a instalação do service worker antes de desconectar a internet e recarregar. Também é possível instalar a demonstração HTTPS como PWA em navegador compatível. O servidor de desenvolvimento não instala o cache de produção.

## Experimente o painel

1. Em **Simulator**, ajuste velocidade, RPM, temperatura, combustível, tensão, marcha e direção. Os botões mudam portas, luzes, setas, freio, ventoinha e ar-condicionado.
2. Selecione **Open doors** e abra **Inspect 3D**. Alterne entre dez vistas da representação estilizada, incluindo motor, térmica e raio X. A versão 2D é estática em aparelhos sem WebGL2.
3. Em **Cooling**, compare **Warm-up**, **Fan cycle** e **Overheating**. O alerta opcional é configurável. Os valores de exemplo não são limites oficiais da Ford.
4. Teste **Connection lost**, **Stale samples** e **Missing sensors**. Leituras ausentes ou antigas aparecem como traços. Volte para **Urban cruise**.
5. Registre duas viagens em **Trips** e compare-as em **More → Analytics**. Registre abastecimentos em **Fuel** e serviços, despesas e lembretes em **More → Maintenance**.
6. Em **More → Telemetry Inspector**, grave uma sessão, examine os bytes sintéticos, faça anotações e exporte o JSON. Reproduza a gravação pelo próprio inspetor.

O modo **Driving** reduz as informações. Uma velocidade real positiva recebida do gateway ao vivo bloqueia interações complexas. Esse recurso depende de dados confiáveis. Configure o dispositivo com o carro estacionado.

| Modelo 3D articulado | Motor e qualidade das leituras |
|---|---|
| ![Portas abertas](assets/screenshots/twin.png) | ![Motor](assets/screenshots/engine.png) |

[Captura 1920 × 1200](assets/screenshots/cockpit-1920.png) · [Simulador](assets/screenshots/simulator.png) · [Arrefecimento](assets/screenshots/cooling.png) · [Inspetor](assets/screenshots/inspector.png)

## Dados, diagnóstico e privacidade

O [catálogo](packages/telemetry-contracts/src/catalog.json) tem 95 sinais candidatos. O [contrato 1.0](packages/telemetry-contracts/) distingue dados simulados, estimados, reais, indisponíveis e desatualizados. Uma estimativa pode ter origem no simulador. O firmware atual emite cinco entradas, incluindo pressão do óleo indisponível. O simulador no navegador oferece mais cenários.

**Engine**, **Cooling**, **Electrical** e **Fuel** exibem medições e histórico. **Diagnostics** mostra falhas, quadro congelado e informações da ECU quando disponíveis. **Hardware** exibe conexão, perdas, capacidades e sensores. **Settings** ajusta origem, WebSocket, unidades do cockpit, tema, brilho e preferências. Não há comandos para apagar falhas ou atuar em módulos do carro.

Os dados ficam no IndexedDB, com até 1.800 pontos numéricos, 500 registros de atividades e três gravações limitadas. Exporte os registros importantes. Não publique capturas reais contendo identificadores. Confira a [arquitetura](docs/architecture/), as [decisões](docs/adr/) e as [ferramentas locais](tools/).

## Eletrônica e firmware

Comece pelo [curso para engenheiros de software](docs/tutorials/automotive-electronics.md) e pelos [exercícios de baixa tensão](docs/tutorials/bench-lessons.md). Consulte o [diagrama de blocos](docs/electrical-engineering/architecture.md), a [lista de componentes candidatos](hardware/bom/candidates.csv) e o [projeto inicial do KiCad](hardware/schematics/). Não há placa pronta para fabricação.

Com PlatformIO Core instalado, use um caminho curto e sem espaços para o projeto ESP-IDF, principalmente no Windows.

```sh
pio run -d firmware -e esp32-s3-sim
```

A configuração de referência usa ESP32-S3-DevKitC-1 com 8 MiB de flash. O gateway de bancada publica dados simulados numa rede Wi-Fi local WPA2. Consulte as [instruções do firmware](docs/embedded-systems/). Em uma bancada isolada, use o painel local para WebSocket sem TLS. O navegador pode bloquear esse acesso a partir de uma página HTTPS.

A [tabela da Alfatest](https://alfatest.com.br/tabela_aplicacao/index.php?inicial=F) cita aplicações 4AFR e 4CFR em anos sobrepostos. Confirme mês de fabricação, ano-modelo, transmissão e identificação externa da ECU, se acessível com segurança por profissional. Guarde a documentação elétrica compatível. Não abra a ECU, não corte o chicote e não intervenha em ABS, airbag ou imobilizador. Remova chassi, placas, números de série, códigos de barras e metadados de localização antes de compartilhar imagens. Consulte a [matriz de lacunas](vehicles/ford/ecosport/2007/1.6-zetec-rocam-flex/research/gaps.md).

## Testes e contribuição

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
```

[Guia de testes](docs/testing/) · [GitHub Actions](https://github.com/thiagomsr20/ecosport-os/actions) · [Issues por fase](https://github.com/thiagomsr20/ecosport-os/issues) · [Contribuição](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Histórico](CHANGELOG.md)

Software original sob [MIT](LICENSE) e hardware original sob [CERN-OHL-P-2.0](hardware/LICENSE). Veja as [licenças de terceiros](docs/THIRD_PARTY.md). Projeto independente, sem vínculo com a Ford.
