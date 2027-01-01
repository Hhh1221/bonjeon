export type Language = "ko" | "en" | "ja";

export interface GenRankMeta {
  api_version: "v2";
  language: Language;
  scope: "national" | "regional";
  region_id: string | null;
  methodology_version: string | null;
  week_start: string | null;
  measured_at: string | null;
  generated_at: string;
}

export interface CategoryRef {
  key: string;
  name_ko: string | null;
  name_en: string;
  name_ja: string | null;
  level: number;
  geo_mode: "city" | "metro" | "country" | null;
}

export interface CategoryLeader {
  id: string;
  slug: string | null;
  name: string;
  score: number | null;
}

export interface CategoryListItem extends CategoryRef {
  parent_key: string | null;
  questions: number;
  regional_questions: number;
  brands: number;
  leaders: CategoryLeader[];
  match: { kind: "exact" | "name" | "question"; score: number } | null;
}

export interface CategoriesResponse {
  meta: GenRankMeta;
  total: number;
  categories: CategoryListItem[];
}

export interface RankingRow {
  id: string;
  slug: string | null;
  name: string;
  rank: number;
  score: number | null;
  previous_rank: number | null;
  url?: string | null;
}

export interface CategoryRankingsResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  week_start: string | null;
  previous_week: string | null;
  methodology_version: string | null;
  total: number;
  offset: number;
  rankings: RankingRow[];
}

export interface GraphNode {
  id: string;
  slug: string | null;
  name: string;
  rank: number;
  answers: number;
}

export interface GraphEdge {
  a: string;
  b: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface GraphSourceDomain {
  domain: string;
  type: string | null;
  answers: number;
}

export interface GraphSourceEntity {
  id: string;
  slug: string | null;
  name: string;
  rank: number;
}

export interface GraphSourceLink {
  domain: string;
  entity_id: string;
  answers: number;
}

export interface CategoryGraphResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  window: {
    from_week: string | null;
    to_week: string | null;
    weeks: 4;
  };
  nodes: GraphNode[];
  edges: GraphEdge[];
  sources: {
    domains: GraphSourceDomain[];
    entities: GraphSourceEntity[];
    links: GraphSourceLink[];
  };
}

export interface CitationUrl {
  url: string;
  title: string | null;
  responses: number;
}

export interface CitationDomain {
  domain: string;
  type:
    | "portal"
    | "social"
    | "community"
    | "directory"
    | "shopping"
    | "media"
    | "reference"
    | "public"
    | "other"
    | null;
  responses: number;
  questions: number;
  models: number;
  urls: CitationUrl[];
}

export interface CategoryMatrixResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  window: {
    from_week: string | null;
    to_week: string | null;
  };
  surfaces: Array<{
    model_id: string;
    name: string;
    role: "scored" | "observed";
    weight: number;
  }>;
  rows: Array<{
    id: string;
    slug: string | null;
    name: string;
    rank: number | null;
    pinned: boolean;
    cells: Array<{
      model_id: string;
      trials: number;
      mentions: number;
    }>;
    total: {
      trials: number;
      mentions: number;
    };
  }>;
}

export interface CategoryHistoryResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  weeks: Array<{ week_start: string; methodology_version: string | null }>;
  entities: Array<{
    id: string;
    slug: string | null;
    name: string;
    current_rank: number | null;
  }>;
  points: Array<{ week_start: string; entity_id: string; rank: number; score: number | null }>;
}

export interface CategoryCitationsResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  week_start: string | null;
  weeks: string[];
  answers: Array<{
    model_id: string;
    asked: number;
    answers: number;
    cited_answers: number;
  }>;
  domains: CitationDomain[];
}

export interface RegionLeaf {
  key: string;
  published: boolean;
  weeks_measured: number;
}

export interface RegionRow {
  id: string;
  slug: string;
  level: "sido" | "sigungu" | "district";
  parent_id: string | null;
  name_ko: string;
  name_en: string;
  name_ja: string | null;
  aliases: string[];
  leaves: RegionLeaf[];
}

export interface RegionsResponse {
  meta: GenRankMeta;
  regions: RegionRow[];
}

export interface RunRow {
  id: string;
  week_start: string;
  scope: "national" | "regional";
  language: Language | null;
  trigger_type: string;
  status: "running" | "completed" | "failed";
  questions_total: number | null;
  questions_completed: number | null;
  started_at: string;
  completed_at: string | null;
}

export interface RunsResponse {
  meta: GenRankMeta;
  runs: RunRow[];
}

export interface EntityOverviewResponse {
  meta: GenRankMeta;
  entity: {
    id: string;
    slug: string | null;
    name: string;
    type: string | null;
    aliases: string[];
    website: string | null;
    region_id: string | null;
    parent_entity_id: string | null;
    categories: CategoryRef[];
    description: string | null;
    region: {
      id: string;
      slug: string;
      level: "sido" | "sigungu" | "district";
      parent_id: string | null;
      name_ko: string;
      name_en: string;
      name_ja: string | null;
    } | null;
    parent: { id: string; slug: string | null; name: string } | null;
    score_summary: {
      inclusion_rate_4w: number | null;
      trials_4w: number;
      mentions_4w: number;
      questions: number;
    };
    site: {
      host: string;
      cited_answers: number | null;
    } | null;
  };
  categories: Array<
    CategoryRef & {
      rank: number;
      total: number | null;
      score: number | null;
      mentions_4w: number;
      questions: number;
    }
  >;
  questions: Array<{
    slug: string;
    text: string;
    status: "active" | "retired";
    from_week: string;
    to_week: string;
    inclusion_rate_4w: number;
    mean_rank: number | null;
  }>;
  co_mentions: Array<{
    id: string;
    slug: string | null;
    name: string;
    answers: number;
    questions: number;
    surfaces: number;
  }>;
  sources: Array<{
    domain: string;
    type: string | null;
    answers: number;
    questions: number;
    surfaces: number;
  }>;
  regions: Array<{
    region_id: string;
    region_slug: string;
    category_key: string | null;
    question_id: string;
    rank: number;
    score: number | null;
    week_start: string | null;
  }>;
  trend: Array<{
    category: CategoryRef;
    points: Array<{
      week_start: string;
      methodology_version: string | null;
      rank: number;
      total: number | null;
    }>;
  }>;
  runs: RunRow[];
  partial: string[];
}

export interface QuestionResultsResponse {
  week_start: string;
  question: {
    id: string;
    slug: string;
    text: string;
    status: string;
    region_id: string | null;
    week_start?: string;
  };
  entities: Array<{
    id: string;
    slug: string | null;
    name: string;
  }>;
  responses: Array<{
    model_id: string;
    entities: Array<{
      id: string;
      slug: string | null;
      name: string;
      rank: number;
    }>;
    citations: Array<{
      url: string;
      domain: string;
      title: string | null;
      type?: string | null;
    }>;
    status: "ok" | "empty" | "failed";
  }>;
}

export interface GenRankErrorBody {
  error: string;
  code: string;
  retry_after_seconds?: number;
  retry_at?: string;
}

export type LoadFail = {
  ok: false;
  status: number;
  code: string;
  message: string;
  retryAfterSeconds?: number;
};

export type LoadOk<T> = {
  ok: true;
  data: T;
  staleAt?: string;
};

export type LoadResult<T> = LoadOk<T> | LoadFail;

export type CourseVibe = "avoid" | "pair" | "classic";

export interface CourseStop {
  id: string;
  slug: string | null;
  name: string;
  displayName: string;
  rank: number | null;
  evidence: string;
  citationDomain: string | null;
  citationTitle: string | null;
  naverUrl: string;
  kakaoUrl: string;
  detailPath: string;
}

export interface CourseCitation {
  domain: string;
  title: string | null;
  url: string | null;
  responses: number;
}

export interface CoursePlan {
  id: string;
  seed: string;
  index: number;
  totalCombos: number;
  vibe: CourseVibe;
  vibeLabel: string;
  categoryKey: string;
  categoryName: string;
  weekStart: string;
  editionLabel: string;
  weekLabel: string;
  regionSlug: string;
  regionLabel: string;
  stops: CourseStop[];
  coMentionTotal: number;
  citations: CourseCitation[];
  rankingNames: Array<{ id: string; name: string; rank: number }>;
  graphWindow: { from_week: string | null; to_week: string | null };
  staleAt?: string;
  genrankCategoryUrl: string;
  genrankWeekUrl: string;
  genrankSourcesUrl: string;
  measureNote: string;
}
