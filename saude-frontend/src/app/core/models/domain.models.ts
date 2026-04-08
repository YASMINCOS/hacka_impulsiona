// ─── Enums ──────────────────────────────────────────────────────────────────

export type NivelRisco =
  | 'BAIXO_VERDE'
  | 'MEDIO_AMARELO'
  | 'ALTO_LARANJA'
  | 'CRITICO_VERMELHO'
  | 'QUEDA_EMERGENCIA';

export type NivelConsciencia = 'A' | 'C' | 'V' | 'P' | 'U';

export type ClassificacaoManchester =
  | 'VERMELHO'
  | 'LARANJA'
  | 'AMARELO'
  | 'VERDE'
  | 'AZUL';

export type SeveridadeAlerta = 'AVISO' | 'URGENTE' | 'EMERGENCIA';

export type StatusPulseira = 'DISPONIVEL' | 'EM_USO' | 'MANUTENCAO';

export type PerfilUsuario = 'MEDICO' | 'ENFERMEIRO' | 'TECNICO_ENFERMAGEM' | 'ADMIN';

export type StatusPaciente = 'ESTAVEL' | 'ATENCAO' | 'CRITICO' | 'ALTA' | 'OBITO';

// ─── Patient ─────────────────────────────────────────────────────────────────

export interface Paciente {
  id: number;
  nome: string;
  dataNascimento?: string;
  cpf?: string;
  idade?: number;
  sexo?: string;
  numeroLeito: string;
  alaHospitalar?: string;
  deviceId?: string;
  status?: StatusPaciente;
  diagnosticoPrincipal?: string;
  dataInternacao?: string;
  fhirPatientId?: string;
  // Computed on frontend
  idadeAnos?: number;
}

// ─── Vital Signs ─────────────────────────────────────────────────────────────

export interface SinalVitalRequest {
  deviceId: string;
  freqRespiratoria: number;
  spo2: number;
  suplementoO2: boolean;
  pas: number;
  pad: number;
  freqCardiaca: number;
  temperatura: number;
  nivelConsciencia: NivelConsciencia;
  aceleracaoQueda: number;
  quedaFlag: boolean;
}

export interface SinalVital {
  id: number;
  paciente?: Paciente;
  deviceId: string;
  timestamp: string;
  freqRespiratoria: number;
  spo2: number;
  suplementoO2: boolean;
  pas: number;
  pad: number;
  freqCardiaca: number;
  temperatura: number;
  nivelConsciencia: NivelConsciencia;
  aceleracaoQueda: number;
  quedaDetectada: boolean;
  news2Score: number;
  nivelRisco: NivelRisco;
}

export interface SinalVitalResponse {
  status: string;
  sinalVitalId: number;
  news2Score: number;
  nivelRisco: NivelRisco;
  quedaDetectada: boolean;
  timestamp: string;
}

// ─── Alerts ──────────────────────────────────────────────────────────────────

export interface Alerta {
  id: number;
  paciente?: Paciente;
  leito?: string;
  nomePaciente?: string;
  tipoAlerta: string;
  mensagem: string;
  severidade: SeveridadeAlerta;
  timestamp: string;
  reconhecido: boolean;
  reconhecidoPor?: string;
  reconhecidoEm?: string;
}

// ─── Triage ──────────────────────────────────────────────────────────────────

export interface TriagemRequest {
  pacienteId: number;
  queixaPrincipal: string;
  classificacaoManchester: ClassificacaoManchester;
  paInicial: string;
  fcInicial: number;
  frInicial: number;
  tempInicial: number;
  spo2Inicial: number;
  escalaDor: number;
  comorbidades?: string;
  medicamentosUso?: string;
  enfermeiroResponsavel: string;
}

export interface Triagem {
  id: number;
  paciente: Paciente;
  queixaPrincipal: string;
  classificacaoManchester: ClassificacaoManchester;
  paInicial: string;
  fcInicial: number;
  frInicial: number;
  tempInicial: number;
  spo2Inicial: number;
  escalaDor: number;
  comorbidades?: string;
  medicamentosUso?: string;
  enfermeiroResponsavel: string;
  dataHora: string;
}

// ─── WebSocket messages ───────────────────────────────────────────────────────

export interface WsMessage {
  type: 'SINAL_VITAL' | 'ALERTA';
}

export interface WsSinalVital extends WsMessage {
  type: 'SINAL_VITAL';
  pacienteId: number;
  deviceId: string;
  nomePaciente: string;
  leito: string;
  freqRespiratoria: number;
  spo2: number;
  pas: number;
  pad: number;
  freqCardiaca: number;
  temperatura: number;
  nivelConsciencia: NivelConsciencia;
  news2Score: number;
  nivelRisco: NivelRisco;
  quedaDetectada: boolean;
}

export interface WsAlerta extends WsMessage {
  type: 'ALERTA';
  id: number;
  leito?: string;
  nomePaciente?: string;
  tipoAlerta: string;
  mensagem: string;
  severidade: SeveridadeAlerta;
  timestamp: string;
}

// ─── UI state helpers ─────────────────────────────────────────────────────────

export interface PatientMonitorState {
  pacienteId: number;
  deviceId: string;
  nomePaciente: string;
  leito: string;
  news2Score: number;
  nivelRisco: NivelRisco;
  quedaDetectada: boolean;
  freqRespiratoria: number;
  spo2: number;
  pas: number;
  pad: number;
  freqCardiaca: number;
  temperatura: number;
  nivelConsciencia: NivelConsciencia;
  updatedAt: Date;
  isNew?: boolean;
}

export interface DashboardStats {
  total: number;
  estaveis: number;
  atencao: number;
  criticos: number;
  alertasAtivos: number;
}

// ─── NEWS2 helpers ────────────────────────────────────────────────────────────

export const RISCO_CONFIG: Record<NivelRisco, { label: string; colorClass: string; badgeClass: string; ringClass: string; }> = {
  BAIXO_VERDE:      { label: 'Estável',    colorClass: 'text-status-green',  badgeClass: 'badge-green',  ringClass: 'ring-status-green' },
  MEDIO_AMARELO:    { label: 'Atenção',    colorClass: 'text-status-yellow', badgeClass: 'badge-yellow', ringClass: 'ring-status-yellow' },
  ALTO_LARANJA:     { label: 'Alto Risco', colorClass: 'text-status-orange', badgeClass: 'badge-orange', ringClass: 'ring-status-orange' },
  CRITICO_VERMELHO: { label: 'Crítico',    colorClass: 'text-status-red',    badgeClass: 'badge-red',    ringClass: 'ring-status-red' },
  QUEDA_EMERGENCIA: { label: 'Emergência', colorClass: 'text-status-pink',   badgeClass: 'badge-pink',   ringClass: 'ring-status-pink' },
};

export const CONSCIENCIA_LABELS: Record<NivelConsciencia, string> = {
  A: 'Alerta',
  C: 'Confusão',
  V: 'Responde à voz',
  P: 'Responde à dor',
  U: 'Irresponsivo',
};

export const MANCHESTER_CONFIG: Record<ClassificacaoManchester, { label: string; color: string; }> = {
  VERMELHO: { label: 'Imediato',    color: '#ef4444' },
  LARANJA:  { label: 'Muito urgente', color: '#f97316' },
  AMARELO:  { label: 'Urgente',     color: '#f59e0b' },
  VERDE:    { label: 'Pouco urgente', color: '#10b981' },
  AZUL:     { label: 'Não urgente', color: '#3b82f6' },
};

// ─── Pulseira (IoT bracelet) ─────────────────────────────────────────────────

export interface Pulseira {
  id: number;
  codigo: string;
  descricao?: string;
  status: StatusPulseira;
  pacienteVinculado?: Paciente;
  vinculadoPor?: string;
  dataVinculacao?: string;
}

export interface CadastroPulseiraRequest {
  codigo: string;
  descricao?: string;
}

export interface VincularPulseiraRequest {
  pacienteId: number;
  codigoPulseira: string;
  vinculadoPor?: string;
}

// ─── Usuario (médico / enfermeiro) ───────────────────────────────────────────

export interface Usuario {
  id: number;
  nome: string;
  login: string;
  registroProfissional?: string;
  perfil: PerfilUsuario;
  ativo: boolean;
}

export interface CadastroUsuarioRequest {
  nome: string;
  login: string;
  senha: string;
  registroProfissional?: string;
  perfil: string;
}

export const STATUS_PULSEIRA_CONFIG: Record<StatusPulseira, { label: string; colorClass: string; badgeClass: string }> = {
  DISPONIVEL: { label: 'Disponível', colorClass: 'text-status-green',  badgeClass: 'badge-green' },
  EM_USO:     { label: 'Em Uso',     colorClass: 'text-primary-600',   badgeClass: 'badge-blue' },
  MANUTENCAO: { label: 'Manutenção', colorClass: 'text-status-yellow', badgeClass: 'badge-yellow' },
};

export const PERFIL_CONFIG: Record<PerfilUsuario, { label: string; badgeClass: string }> = {
  MEDICO:              { label: 'Médico',             badgeClass: 'badge-blue' },
  ENFERMEIRO:          { label: 'Enfermeiro(a)',       badgeClass: 'badge-green' },
  TECNICO_ENFERMAGEM:  { label: 'Técnico Enfermagem',  badgeClass: 'badge-yellow' },
  ADMIN:               { label: 'Administrador',       badgeClass: 'badge-orange' },
};
