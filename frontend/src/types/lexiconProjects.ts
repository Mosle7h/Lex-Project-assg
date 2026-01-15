export interface LexiconProject {
  id: string;
  name: string;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

/* ===== ROOT ===== */
export interface LexiconRoot {
  id: string;
  root: string;
  project_id: string;
  created_at: string;
  updated_at: string;
}

/* ===== LEXEME ===== */
export interface LexiconLexeme {
  id: string;
  lemma: string;
  pos: string;
  gloss: string | null;
  gloss_msa: string | null;
  root_id: string;
  created_at: string;
  updated_at: string;
}

/* ===== INFLECTION ===== */
export interface LexiconInflection {
  id: string;
  form: string;
  analysis: string | null;
  features: string | null;
  pronunciation: string | null;
  lexeme_id: string;
  created_at: string;
  updated_at: string;
}
