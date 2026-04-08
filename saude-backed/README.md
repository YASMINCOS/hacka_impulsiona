# Saude — Sistema de Monitoramento Contínuo de Sinais Vitais

Backend Java Spring Boot + Painel Web em tempo real.

## Arquitetura

```
Pulseira IoT (ESP32/Wokwi)
        │ HTTP POST
        ▼
┌─────────────────────────────────┐
│   Spring Boot Backend (Java)    │
│                                 │
│  POST /api/sinais-vitais        │ ← Recebe dados da pulseira
│   └─ News2Service               │   Calcula NEWS2
│   └─ FallDetectionLogic         │   Detecta queda/desmaio
│   └─ AlertaService              │   Gera alertas
│   └─ WebSocket push             │ → Envia para o painel
│                                 │
│  GET  /api/sinais-vitais/painel │ ← Painel busca última leitura
│  GET  /api/alertas/ativos       │ ← Alertas não reconhecidos
│  POST /api/triagem              │ ← Registro de triagem
│  GET  /api/pacientes/{id}/fhir  │ ← Integração HL7 FHIR
│                                 │
│  ws://localhost:8080/ws/monitor │ ← WebSocket tempo real
└─────────────────────────────────┘
        │ WebSocket
        ▼
   Painel Web (painel.html)
```

## Como rodar

### Pré-requisitos
- Java 17+
- Maven 3.8+

### Backend
```bash
cd saude-backend
mvn spring-boot:run
```

Backend sobe em: http://localhost:8080
Console H2 (banco em memória): http://localhost:8080/h2-console

### Painel
Abra `painel.html` diretamente no navegador.
Configure a URL do backend (padrão: `http://localhost:8080`).

---

## Endpoints da API

### Sinais Vitais (Pulseira → Backend)

```
POST /api/sinais-vitais
Content-Type: application/json

{
  "deviceId": "PULSEIRA-001",
  "freqRespiratoria": 18,
  "spo2": 96.5,
  "suplementoO2": false,
  "pas": 120,
  "pad": 80,
  "freqCardiaca": 75,
  "temperatura": 36.8,
  "nivelConsciencia": "A",
  "aceleracaoQueda": 2.1,
  "quedaFlag": false
}
```

**Resposta:**
```json
{
  "status": "processado",
  "sinalVitalId": 1,
  "news2Score": 0,
  "nivelRisco": "BAIXO_VERDE",
  "quedaDetectada": false,
  "timestamp": "2024-01-15T10:30:00"
}
```

---

### Vincular pulseira a paciente

```
PATCH /api/pacientes/{id}/vincular-pulseira
{ "deviceId": "PULSEIRA-001" }
```

### Registrar triagem

```
POST /api/triagem
{
  "pacienteId": 1,
  "queixaPrincipal": "Dor torácica",
  "classificacaoManchester": "LARANJA",
  "paInicial": "130/85",
  "fcInicial": 95,
  "frInicial": 20,
  "tempInicial": 37.8,
  "spo2Inicial": 94.0,
  "escalaDor": 7,
  "comorbidades": "HAS, DM2",
  "medicamentosUso": "Metformina, Enalapril",
  "enfermeiroResponsavel": "Enf. Maria"
}
```

### Reconhecer alerta

```
PATCH /api/alertas/{id}/reconhecer
{ "usuario": "Dr. João" }
```

---

## Score NEWS2

| Score | Risco       | Monitoramento  | Ação                             |
|-------|-------------|----------------|----------------------------------|
| 0     | Verde       | 12h            | Rotina                           |
| 1-4   | Verde baixo | 12h            | Rotina                           |
| 3 (1 param) | Amarelo | 4-6h        | Comunicar enfermeiro             |
| 5-6   | Laranja     | 1h             | Acionar médico responsável       |
| 7+    | Vermelho    | Contínuo       | Emergência — avaliar UTI         |
| Queda | Emergência  | Imediato       | Acionar equipe de emergência     |

---

## Sensor de Queda/Desmaio

A pulseira detecta queda de duas formas:
1. **Flag explícita**: firmware ESP32 detecta queda e seta `quedaFlag: true`
2. **Acelerômetro**: magnitude `aceleracaoQueda >= 15 m/s²` → queda detectada

Configure o threshold em `application.properties`:
```
saude.sensor.fall-threshold=15.0
```

---

## Integração HL7 FHIR

Para integrar com sistemas existentes (TrakCare, e-SUS APS, RNDS):

1. Ative em `application.properties`:
   ```
   saude.fhir.enabled=true
   saude.fhir.server-url=https://seu-servidor-fhir/baseR4
   ```

2. Vincule o ID FHIR ao paciente:
   ```
   PUT /api/pacientes/{id}
   { "fhirPatientId": "patient-12345" }
   ```

3. O backend passa a buscar automaticamente comorbidades, medicamentos e histórico.

---

## Código Wokwi (ESP32) — Payload de exemplo

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = "SUA_REDE";
const char* password = "SUA_SENHA";
const char* backendUrl = "http://192.168.1.X:8080/api/sinais-vitais";
const char* deviceId = "PULSEIRA-001";

void enviarSinaisVitais(float fc, float spo2, float temp, float acel) {
  HTTPClient http;
  http.begin(backendUrl);
  http.addHeader("Content-Type", "application/json");

  StaticJsonDocument<512> doc;
  doc["deviceId"] = deviceId;
  doc["freqCardiaca"] = (int)fc;
  doc["spo2"] = spo2;
  doc["temperatura"] = temp;
  doc["aceleracaoQueda"] = acel;
  doc["quedaFlag"] = (acel > 15.0);
  doc["nivelConsciencia"] = "A";

  String body;
  serializeJson(doc, body);

  int code = http.POST(body);
  http.end();
}
```

---

## Trocar H2 por PostgreSQL (produção)

Em `application.properties`, troque:
```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/saudedb
spring.datasource.driver-class-name=org.postgresql.Driver
spring.datasource.username=saude
spring.datasource.password=senha_segura
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
```

Adicione em `pom.xml`:
```xml
<dependency>
  <groupId>org.postgresql</groupId>
  <artifactId>postgresql</artifactId>
</dependency>
```
