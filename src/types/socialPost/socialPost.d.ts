type SocialPostApproval = "PENDING" | "CHANGES";

type SocialPostFormat = "IMAGE" | "CAROUSEL" | "REEL" | "STORY";

// Mídia do story: imagem gerada pela IA ou vídeo com roteiro
type SocialStoryMedia = "IMAGE" | "VIDEO";
type SocialPlatform = "FACEBOOK" | "INSTAGRAM";
type SocialPostStatus = "GENERATING" | "READY" | "SCHEDULED" | "PUBLISHING" | "PUBLISHED" | "PARTIAL" | "FAILED";
type SocialMediaStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED";
type SocialTargetStatus = "PENDING" | "PUBLISHING" | "PUBLISHED" | "FAILED";

type SocialScriptScene = { tempo?: string; fala?: string; legenda?: string; imagem?: string };

type RecordingScript = {
  title: string | null;
  why: string | null;
  seconds: number;
  script: SocialScript;
  teleprompter: string;
};

type SocialScript = {
  titulo?: string;
  gancho?: string;
  cenas?: SocialScriptScene[];
  chamada?: string;
  duracaoSegundos?: number;
  porQue?: string;
};

type SocialPostMedia = {
  id: string;
  postId: string;
  position: number;
  kind: "IMAGE" | "VIDEO";
  origin: "GENERATED" | "UPLOADED";
  prompt: string | null;
  status: SocialMediaStatus;
  mimeType: string | null;
  error: string | null;
  // Link temporário do arquivo
  url: string | null;
};

type SocialPostTarget = {
  id: string;
  platform: SocialPlatform;
  status: SocialTargetStatus;
  externalId: string | null;
  permalink: string | null;
  error: string | null;
  publishedAt: string | null;
  // Resultados da rede copiados pela rotina (a cada 6 horas)
  insights?: SocialPostInsights | null;
  insightsAt?: string | null;
};

// Nulo quando a rede não informa a métrica
type SocialPostInsights = {
  reach: number | null;
  impressions: number | null;
  reactions: number | null;
  comments: number | null;
  shares: number | null;
  saved: number | null;
  clicks: number | null;
};

type SocialPostResults = {
  days: number;
  posts: number;
  total: SocialPostInsights;
  // Permissões da Meta que faltam para ler todos os números
  missingScopes?: string[];
  engagement: number | null;
  items: {
    id: string;
    title: string;
    format: SocialPostFormat;
    platforms: SocialPlatform[];
    publishedAt: string | null;
    thumbnailUrl: string | null;
    thumbnailKind: "IMAGE" | "VIDEO" | null;
    insights: SocialPostInsights;
    engagement: number | null;
    insightsAt: string | null;
  }[];
};

type SocialPatternDimension = "FORMAT" | "HOOK" | "VISUAL" | "CTA" | "PILLAR" | "WEEKDAY" | "PERIOD";
type SocialPatternStatus = "WINNER" | "WEAK" | "AVERAGE" | "TESTING";

type SocialPatternItem = {
  dimension: SocialPatternDimension;
  value: string;
  posts: number;
  // 1 = média da própria conta
  lift: number;
  status: SocialPatternStatus;
  conversations: number | null;
};

type SocialPatterns = {
  published: number;
  measured: number;
  // Publicadas que ainda não completaram 7 dias (story, 24 horas)
  waiting: number;
  byReach: boolean;
  items: SocialPatternItem[];
  best: { id: string; title: string; format: SocialPostFormat; lift: number }[];
};

type SocialPost = {
  id: string;
  idea: string;
  format: SocialPostFormat;
  platforms: SocialPlatform[];
  caption: string | null;
  hashtags: string[];
  script: SocialScript | null;
  // Falas do roteiro prontas para o teleprompter
  teleprompter?: string | null;
  status: SocialPostStatus;
  error: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  // Dia previsto no planejamento enquanto não é agendada
  plannedFor?: string | null;
  // Aprovação de quem cria sem poder publicar: PENDING aguardando, CHANGES com ajuste pedido; nulo sem pedido aberto
  approvalStatus: SocialPostApproval | null;
  approvalNote: string | null;
  approvalRequestedByUserId: string | null;
  approvalRequestedAt: string | null;
  // Arte da pauta semanal: tema, pilar e alterações já pedidas (2 inclusas)
  artAgendaId?: string | null;
  artTheme?: string | null;
  artPillar?: string | null;
  artRevisions?: number;
  createdAt: string;
  updatedAt: string;
  media: SocialPostMedia[];
  targets: SocialPostTarget[];
};

type SocialPostSetup = {
  connected: boolean;
  metaPageId: string | null;
  pageName: string | null;
  instagramAccountId: string | null;
  instagramUsername: string | null;
  hasIdentity: boolean;
  missingScopes: Record<SocialPlatform, string[]>;
};

type BrandIdentityData = {
  colors: string[];
  visualStyle: string;
  logoDescription: string;
  engagingThemes: string[];
  summary: string;
};

type BrandSourceStatus = "OK" | "MISSING_PERMISSION" | "NOT_LINKED" | "FAILED";

type BrandReferencePost = {
  platform: SocialPlatform;
  caption: string | null;
  mediaUrl: string | null;
  permalink: string | null;
  likes: number;
  comments: number;
  shares: number;
  postedAt: string | null;
};

// Identidade da marca do cliente, uma só para postagens, e-mails e anúncios
type BrandIdentity = {
  clientId: string;
  metaPageId: string | null;
  pageName: string | null;
  instagramAccountId: string | null;
  instagramUsername: string | null;
  // Base da marca: o que vende, para quem, regras e diferenciais
  about: string | null;
  // Perfil montado pela IA a partir da base e revisado pelo usuário
  profile: AdBrandProfileData | null;
  profileUpdatedAt: string | null;
  // Arquivos da base, já lidos como texto
  files: AdBrandSource[];
  fixedHashtags: string[];
  // Pilares de conteúdo: temas fixos que as postagens revezam
  contentPillars?: ContentPillar[];
  // Nichos para quem a empresa anuncia: 1 principal e até 2 secundários ou em teste
  niches?: BrandNiche[];
  // Região dos anúncios: onde a empresa atende (padrão e limite de todo conjunto da Meta) e o que fica fora
  adLocations?: AdPlanLocation[];
  adExcludedLocations?: AdPlanLocation[];
  logoUploaded: boolean;
  hasLogo: boolean;
  logoUrl: string | null;
  identity: BrandIdentityData | null;
  posts: BrandReferencePost[];
  sources: { page: BrandSourceStatus; facebookPosts: BrandSourceStatus; instagram: BrandSourceStatus; details: string[] } | null;
  status: "PENDING" | "SYNCING" | "DONE" | "FAILED";
  error: string | null;
  identityUpdatedAt: string | null;
};

type BrandPage = { id: string; name: string; canPublish: boolean };

type ContentPillar = { name: string; description: string; share: number };

type NicheRole = "MAIN" | "SECONDARY" | "TEST";

// Notas de 1 a 5 da IA nos quatro critérios de um bom nicho
type NicheScores = { pain: number; purchasingPower: number; reach: number; growth: number };

type BrandNiche = {
  id?: string;
  name: string;
  role: NicheRole;
  who: string;
  pain: string;
  desire: string;
  objections: string[];
  // Palavras e expressões do próprio cliente
  words: string[];
  region: string;
  // Formas de abordar no anúncio
  angles: string[];
  evidence: string;
  scores: NicheScores | null;
};

type ArtAgendaStatus = "GENERATING" | "READY" | "FAILED" | "SKIPPED";
type ArtRevisionTarget = "CAPTION" | "IMAGE" | "BOTH";

type ArtAgendaSettings = {
  enabled: boolean;
  platforms: SocialPlatform[];
  // 0 = domingo
  weekdays: number[];
  hour: number;
  formats: SocialPostFormat[];
};

type ArtAgendaItem = {
  day: string;
  pillar: string | null;
  theme: string;
  format: SocialPostFormat;
  idea: string;
  why: string;
  // REPEAT: usa o que já venceu na conta; TEST: experimenta algo novo
  mode?: "REPEAT" | "TEST" | null;
  postId: string | null;
};

type ArtAgendaWeek = {
  // AAAA-MM-DD da segunda-feira
  weekStart: string;
  // unlimited: sem limites de uso (fase de testes), a cota é uma arte por dia escolhido na pauta
  usage: { quota: number; used: number; remaining: number; unlimited?: boolean };
  agenda: {
    id: string;
    status: ArtAgendaStatus;
    summary: string | null;
    skippedReason: string | null;
    error: string | null;
    items: ArtAgendaItem[];
    updatedAt: string;
  } | null;
  posts: SocialPost[];
};

type OrganicLink = {
  id: string;
  socialPostId: string | null;
  code: string;
  name: string;
  whatsappConfigurationId: string;
  message: string;
  clicks: number;
  active: boolean;
  conversations: number;
  url: string;
  createdAt: string;
};
