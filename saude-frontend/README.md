# Saúde — Frontend Angular

Interface moderna para monitoramento contínuo de sinais vitais, integrada ao backend Spring Boot via REST + WebSocket.

## Stack

- **Angular 17** — Standalone components, Signals, `inject()`
- **Tailwind CSS 3** — Design system customizado (fontes Syne + DM Sans + JetBrains Mono)
- **RxJS** — Apenas onde necessário (HTTP, WebSocket)

## Estrutura do projeto

```
src/
├── app/
│   ├── core/
│   │   ├── models/
│   │   │   └── domain.models.ts       ← Todos os tipos TypeScript
│   │   └── services/
│   │       ├── api.service.ts         ← Base HTTP
│   │       ├── monitor.service.ts     ← WebSocket + Signals globais
│   │       ├── paciente.service.ts
│   │       ├── sinal-vital.service.ts
│   │       ├── alerta.service.ts
│   │       └── triagem.service.ts
│   ├── features/
│   │   ├── dashboard/
│   │   │   ├── dashboard.component.ts  ← Grid de pacientes + simulador
│   │   │   └── patient-card.component.ts
│   │   ├── patient-detail/
│   │   │   └── patient-detail.component.ts ← Vitais + histórico + triagem
│   │   └── triage/
│   │       └── triage-form.component.ts    ← Formulário Manchester
│   ├── shared/
│   │   └── components/
│   │       ├── risk-badge.component.ts
│   │       └── news2-ring.component.ts
│   ├── app.component.ts   ← Shell (sidebar + header + alert bar)
│   ├── app.routes.ts
│   └── app.config.ts
├── environments/
│   └── environment.ts     ← apiUrl + wsUrl
└── styles.css             ← Design system Tailwind
```

## Como rodar

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar backend

Edite `src/environments/environment.ts`:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080',   // URL do Spring Boot
  wsUrl:  'ws://localhost:8080/ws/monitor',
};
```

### 3. Rodar

```bash
npm start
# Acesse: http://localhost:4200
```

## Funcionalidades

| Tela | Descrição |
|------|-----------|
| **Dashboard** | Cards de todos os pacientes com sinais vitais ao vivo, filtros por risco, stats gerais, alert bar, simulador IoT |
| **Detalhe do Paciente** | Vitais em tempo real, histórico em tabela, triagem Manchester, lista de alertas |
| **Formulário de Triagem** | Classificação Manchester visual, escala de dor, sinais vitais iniciais, comorbidades |

## Rotas

```
/dashboard          → Monitoramento geral
/pacientes/:id      → Detalhe do paciente
/triagem/:id        → Registrar triagem
```

## Endpoints consumidos

| Método | Endpoint | Uso |
|--------|----------|-----|
| `POST` | `/api/sinais-vitais` | Simulador IoT |
| `GET`  | `/api/sinais-vitais/painel` | Hidratação inicial |
| `GET`  | `/api/sinais-vitais/:id/historico` | Histórico do paciente |
| `GET`  | `/api/pacientes/:id` | Dados do paciente |
| `PATCH`| `/api/pacientes/:id/vincular-pulseira` | Vincular device |
| `GET`  | `/api/alertas/ativos` | Alertas ativos |
| `GET`  | `/api/alertas/:pacienteId` | Alertas do paciente |
| `PATCH`| `/api/alertas/:id/reconhecer` | ACK de alerta |
| `POST` | `/api/triagem` | Registrar triagem |
| `GET`  | `/api/triagem/:pacienteId` | Buscar triagem |
| `WS`   | `ws://.../ws/monitor` | Stream tempo real |

## Build produção

```bash
npm run build
# Output: dist/saude-frontend/
```
