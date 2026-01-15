// src/routes/lexicon-projects/$projectId.tsx
import * as React from 'react';
import { createFileRoute } from '@tanstack/react-router';

import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Separator } from '../../components/ui/separator';
import { ScrollArea } from '../../components/ui/scroll-area';
import { EditableField } from '../../components/ui/editable-field';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { LoadingSpinner } from '../../components/ui/loading-spinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { Badge } from '../../components/ui/badge';

import { apiClient } from '../../services/api_client';

import {
  useCreateInflection,
  useCreateLexeme,
  useCreateRoot,
  useDeleteInflection,
  useDeleteLexeme,
  useDeleteRoot,
  useLexemeInflections,
  useLexiconProject,
  useLexiconRoots,
  useRootLexemes,
  useUpdateInflection,
  useUpdateLexeme,
  useUpdateRoot,
} from '../../hooks/lexiconProjects';

type RootItem = { id: string; root: string; project_id?: string };
type LexemeItem = {
  id: string;
  lemma: string;
  pos?: string | null;
  gloss?: string | null;
  gloss_msa?: string | null;
  root_id?: string;
};
type InflectionItem = {
  id: string;
  form: string;
  analysis?: string | null;
  features?: string | null;
  pronunciation?: string | null;
  lexeme_id?: string;
};

export const Route = createFileRoute('/lexicon-projects/$projectId')({
  component: LexiconProjectDetailPage,
});

function LexiconProjectDetailPage() {
  const { projectId } = Route.useParams();

  const projectQ = useLexiconProject(projectId);
  const rootsQ = useLexiconRoots(projectId);

  const [selectedRootId, setSelectedRootId] = React.useState<string | null>(null);
  const [selectedLexemeId, setSelectedLexemeId] = React.useState<string | null>(null);

  // Maknuune import UI state
  const [importFile, setImportFile] = React.useState<File | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [importError, setImportError] = React.useState<string | null>(null);
  const [importResult, setImportResult] = React.useState<{
    roots_created: number;
    lexemes_created: number;
    inflections_created: number;
    rows_processed: number;
  } | null>(null);

  // Keep selection stable when data loads/changes
  React.useEffect(() => {
    const roots = (rootsQ.data || []) as RootItem[];
    if (!roots.length) {
      setSelectedRootId(null);
      setSelectedLexemeId(null);
      return;
    }
    if (!selectedRootId || !roots.some((r) => r.id === selectedRootId)) {
      setSelectedRootId(roots[0].id);
      setSelectedLexemeId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootsQ.data]);

  const lexemesQ = useRootLexemes(selectedRootId ?? undefined);

  React.useEffect(() => {
    const lexemes = (lexemesQ.data || []) as LexemeItem[];
    if (!lexemes.length) {
      setSelectedLexemeId(null);
      return;
    }
    if (!selectedLexemeId || !lexemes.some((l) => l.id === selectedLexemeId)) {
      setSelectedLexemeId(lexemes[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lexemesQ.data, selectedRootId]);

  const inflectionsQ = useLexemeInflections(selectedLexemeId ?? undefined);

  // Mutations
  const createRootM = useCreateRoot(projectId);
  const updateRootM = useUpdateRoot(projectId);
  const deleteRootM = useDeleteRoot(projectId);

  const createLexemeM = useCreateLexeme(selectedRootId || '');
  const updateLexemeM = useUpdateLexeme(selectedRootId || '');
  const deleteLexemeM = useDeleteLexeme(selectedRootId || '');

  const createInflM = useCreateInflection(selectedLexemeId || '');
  const updateInflM = useUpdateInflection(selectedLexemeId || '');
  const deleteInflM = useDeleteInflection(selectedLexemeId || '');

  // Local input state
  const [newRoot, setNewRoot] = React.useState('');
  const [newLemma, setNewLemma] = React.useState('');
  const [newPos, setNewPos] = React.useState('');
  const [newGloss, setNewGloss] = React.useState('');
  const [newGlossMsa, setNewGlossMsa] = React.useState('');

  const [newForm, setNewForm] = React.useState('');
  const [newAnalysis, setNewAnalysis] = React.useState('');
  const [newFeatures, setNewFeatures] = React.useState('');
  const [newPron, setNewPron] = React.useState('');

  const isLoading =
    projectQ.isLoading || rootsQ.isLoading || lexemesQ.isLoading || inflectionsQ.isLoading;

  if (projectQ.isError) {
    return (
      <div className="p-6">
        <ErrorState title="Failed to load project" description="Please try again." />
      </div>
    );
  }

  if (isLoading && !projectQ.data) {
    return (
      <div className="p-6">
        <LoadingSpinner />
      </div>
    );
  }

  const projectName = (projectQ.data as any)?.name ?? 'Lexicon Project';

  const roots = (rootsQ.data || []) as RootItem[];
  const lexemes = (lexemesQ.data || []) as LexemeItem[];
  const inflections = (inflectionsQ.data || []) as InflectionItem[];

  const selectedRoot = roots.find((r) => r.id === selectedRootId) || null;
  const selectedLexeme = lexemes.find((l) => l.id === selectedLexemeId) || null;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{projectName}</h1>
          <p className="text-sm text-muted-foreground">
            Roots in sidebar → Lexemes as tabs → Inflections as detailed entries
          </p>
        </div>
      </div>

      {/* Import Maknuune */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Import Maknuune TSV</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <input
              type="file"
              accept=".tsv,text/tab-separated-values,text/plain"
              onChange={(e) => {
                setImportError(null);
                setImportResult(null);
                setImportFile(e.target.files?.[0] ?? null);
              }}
            />

            <div className="flex items-center gap-2">
              <Button
                onClick={async () => {
                  if (!importFile) return;
                  setImporting(true);
                  setImportError(null);
                  setImportResult(null);

                  try {
                    const form = new FormData();
                    form.append('file', importFile);

                    const res = await apiClient.post(
                      `/api/v1/lexicon/projects/${projectId}/import/maknuune`,
                      form,
                      { headers: { 'Content-Type': 'multipart/form-data' } }
                    );

                    setImportResult(res.data);
                    setImportFile(null);
                  } catch (err: any) {
                    const msg =
                      err?.response?.data?.detail ||
                      err?.message ||
                      'Import failed. Please check the file and try again.';
                    setImportError(String(msg));
                  } finally {
                    setImporting(false);
                  }
                }}
                disabled={!importFile || importing}
              >
                {importing ? 'Importing…' : 'Import TSV'}
              </Button>

              {importing ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <LoadingSpinner />
                  <span>Uploading & processing…</span>
                </div>
              ) : null}
            </div>
          </div>

          {importError ? (
            <div className="text-sm text-destructive">{importError}</div>
          ) : importResult ? (
            <div className="text-sm text-muted-foreground">
              Imported {importResult.rows_processed} rows • {importResult.roots_created} roots •{' '}
              {importResult.lexemes_created} lexemes • {importResult.inflections_created} inflections
            </div>
          ) : (
            <div className="text-xs text-muted-foreground">
              Upload the Maknuune TSV file (tab-separated with headers: ROOT, LEMMA, FORM, ANALYSIS, GLOSS).
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-12 gap-4">
        {/* Sidebar: Roots */}
        <Card className="col-span-12 md:col-span-4 lg:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Roots</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={newRoot}
                onChange={(e) => setNewRoot(e.target.value)}
                placeholder='e.g., "k-t-b"'
              />
              <Button
                onClick={async () => {
                  const val = newRoot.trim();
                  if (!val) return;
                  await createRootM.mutateAsync({ root: val });
                  setNewRoot('');
                }}
                disabled={createRootM.isPending}
              >
                Add
              </Button>
            </div>

            <Separator />

            <ScrollArea className="h-[520px] pr-2">
              <div className="space-y-2">
                {roots.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No roots yet.</div>
                ) : (
                  roots.map((r) => {
                    const active = r.id === selectedRootId;
                    return (
                      <div
                        key={r.id}
                        className={[
                          'rounded-lg border p-2 cursor-pointer',
                          active ? 'bg-muted' : 'hover:bg-muted/50',
                        ].join(' ')}
                        onClick={() => setSelectedRootId(r.id)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs text-muted-foreground">Root</div>
                            <EditableField
                              value={r.root}
                              onSave={async (val) => {
                                const next = String(val).trim();
                                if (!next || next === r.root) return;
                                await updateRootM.mutateAsync({
                                  rootId: r.id,
                                  payload: { root: next },
                                });
                              }}
                            />
                          </div>

                          <ConfirmDialog
                            title="Delete root?"
                            description="This will delete the root and its lexemes/inflections."
                            confirmText="Delete"
                            trigger={
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={(e) => e.stopPropagation()}
                              >
                                Delete
                              </Button>
                            }
                            onConfirm={async () => {
                              await deleteRootM.mutateAsync(r.id);
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Main: Lexemes + Inflections */}
        <div className="col-span-12 md:col-span-8 lg:col-span-9 space-y-4">
          {/* Root header */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                Root Details
                {selectedRoot?.root ? <Badge variant="secondary">{selectedRoot.root}</Badge> : null}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!selectedRoot ? (
                <div className="text-sm text-muted-foreground">Select a root to begin.</div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Root</div>
                      <EditableField
                        value={selectedRoot.root}
                        onSave={async (val) => {
                          const next = String(val).trim();
                          if (!next || next === selectedRoot.root) return;
                          await updateRootM.mutateAsync({
                            rootId: selectedRoot.id,
                            payload: { root: next },
                          });
                        }}
                      />
                    </div>

                    <div className="flex items-end justify-end">
                      <div className="text-xs text-muted-foreground">
                        Lexemes: {lexemes.length} • Inflections:{' '}
                        {inflectionsQ.data ? (inflectionsQ.data as any[]).length : 0}
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Create Lexeme */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                    <Input
                      value={newLemma}
                      onChange={(e) => setNewLemma(e.target.value)}
                      placeholder="Lemma (required)"
                    />
                    <Input value={newPos} onChange={(e) => setNewPos(e.target.value)} placeholder="POS" />
                    <Input
                      value={newGloss}
                      onChange={(e) => setNewGloss(e.target.value)}
                      placeholder="Gloss"
                    />
                    <Input
                      value={newGlossMsa}
                      onChange={(e) => setNewGlossMsa(e.target.value)}
                      placeholder="Gloss (MSA)"
                    />
                    <Button
                      onClick={async () => {
                        if (!selectedRootId) return;
                        const lemma = newLemma.trim();
                        if (!lemma) return;

                        await createLexemeM.mutateAsync({
                          lemma,
                          pos: newPos.trim() || undefined,
                          gloss: newGloss.trim() || undefined,
                          gloss_msa: newGlossMsa.trim() || undefined,
                        });

                        setNewLemma('');
                        setNewPos('');
                        setNewGloss('');
                        setNewGlossMsa('');
                      }}
                      disabled={!selectedRootId || createLexemeM.isPending}
                    >
                      Add Lexeme
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Lexeme tabs */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Lexemes</CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedRootId ? (
                <div className="text-sm text-muted-foreground">Select a root first.</div>
              ) : lexemes.length === 0 ? (
                <div className="text-sm text-muted-foreground">No lexemes yet.</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {lexemes.map((l) => {
                    const active = l.id === selectedLexemeId;
                    return (
                      <button
                        key={l.id}
                        className={[
                          'px-3 py-1 rounded-full border text-sm',
                          active ? 'bg-muted' : 'hover:bg-muted/50',
                        ].join(' ')}
                        onClick={() => setSelectedLexemeId(l.id)}
                      >
                        {l.lemma}
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Lexeme editor + inflections */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between gap-3">
                <span>Lexeme Details</span>

                {selectedLexeme ? (
                  <ConfirmDialog
                    title="Delete lexeme?"
                    description="This will delete the lexeme and all its inflections."
                    confirmText="Delete"
                    trigger={
                      <Button variant="destructive" size="sm">
                        Delete Lexeme
                      </Button>
                    }
                    onConfirm={async () => {
                      await deleteLexemeM.mutateAsync(selectedLexeme.id);
                      setSelectedLexemeId(null);
                    }}
                  />
                ) : null}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {!selectedLexeme ? (
                <div className="text-sm text-muted-foreground">Select a lexeme to edit.</div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <Field label="Lemma">
                      <EditableField
                        value={selectedLexeme.lemma}
                        onSave={async (val) => {
                          const next = String(val).trim();
                          if (!next || next === selectedLexeme.lemma) return;
                          await updateLexemeM.mutateAsync({
                            lexemeId: selectedLexeme.id,
                            payload: { lemma: next },
                          });
                        }}
                      />
                    </Field>

                    <Field label="POS">
                      <EditableField
                        value={selectedLexeme.pos ?? ''}
                        placeholder="—"
                        onSave={async (val) => {
                          const next = String(val).trim();
                          await updateLexemeM.mutateAsync({
                            lexemeId: selectedLexeme.id,
                            payload: { pos: next },
                          });
                        }}
                      />
                    </Field>

                    <Field label="Gloss">
                      <EditableField
                        value={selectedLexeme.gloss ?? ''}
                        placeholder="—"
                        onSave={async (val) => {
                          const next = String(val).trim();
                          await updateLexemeM.mutateAsync({
                            lexemeId: selectedLexeme.id,
                            payload: { gloss: next },
                          });
                        }}
                      />
                    </Field>

                    <Field label="Gloss (MSA)">
                      <EditableField
                        value={selectedLexeme.gloss_msa ?? ''}
                        placeholder="—"
                        onSave={async (val) => {
                          const next = String(val).trim();
                          await updateLexemeM.mutateAsync({
                            lexemeId: selectedLexeme.id,
                            payload: { gloss_msa: next },
                          });
                        }}
                      />
                    </Field>
                  </div>

                  <Separator />

                  {/* Create Inflection */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                    <Input
                      value={newForm}
                      onChange={(e) => setNewForm(e.target.value)}
                      placeholder="Form (required)"
                    />
                    <Input
                      value={newAnalysis}
                      onChange={(e) => setNewAnalysis(e.target.value)}
                      placeholder="Analysis"
                    />
                    <Input
                      value={newFeatures}
                      onChange={(e) => setNewFeatures(e.target.value)}
                      placeholder="Features"
                    />
                    <Input
                      value={newPron}
                      onChange={(e) => setNewPron(e.target.value)}
                      placeholder="Pronunciation"
                    />
                    <Button
                      onClick={async () => {
                        if (!selectedLexemeId) return;
                        const form = newForm.trim();
                        if (!form) return;

                        await createInflM.mutateAsync({
                          form,
                          analysis: newAnalysis.trim() || undefined,
                          features: newFeatures.trim() || undefined,
                          pronunciation: newPron.trim() || undefined,
                        });

                        setNewForm('');
                        setNewAnalysis('');
                        setNewFeatures('');
                        setNewPron('');
                      }}
                      disabled={!selectedLexemeId || createInflM.isPending}
                    >
                      Add Inflection
                    </Button>
                  </div>

                  {/* Inflections list */}
                  <div className="rounded-lg border">
                    <div className="grid grid-cols-12 gap-2 px-3 py-2 text-xs text-muted-foreground border-b">
                      <div className="col-span-3">Form</div>
                      <div className="col-span-3">Analysis</div>
                      <div className="col-span-3">Features</div>
                      <div className="col-span-2">Pronunciation</div>
                      <div className="col-span-1 text-right">Actions</div>
                    </div>

                    {inflections.length === 0 ? (
                      <div className="p-3 text-sm text-muted-foreground">No inflections yet.</div>
                    ) : (
                      <div className="divide-y">
                        {inflections.map((inf) => (
                          <div key={inf.id} className="grid grid-cols-12 gap-2 px-3 py-2 items-start">
                            <div className="col-span-3">
                              <EditableField
                                value={inf.form}
                                onSave={async (val) => {
                                  const next = String(val).trim();
                                  if (!next || next === inf.form) return;
                                  await updateInflM.mutateAsync({
                                    inflectionId: inf.id,
                                    payload: { form: next },
                                  });
                                }}
                              />
                            </div>

                            <div className="col-span-3">
                              <EditableField
                                value={inf.analysis ?? ''}
                                placeholder="—"
                                onSave={async (val) => {
                                  const next = String(val).trim();
                                  await updateInflM.mutateAsync({
                                    inflectionId: inf.id,
                                    payload: { analysis: next },
                                  });
                                }}
                              />
                            </div>

                            <div className="col-span-3">
                              <EditableField
                                value={inf.features ?? ''}
                                placeholder="—"
                                onSave={async (val) => {
                                  const next = String(val).trim();
                                  await updateInflM.mutateAsync({
                                    inflectionId: inf.id,
                                    payload: { features: next },
                                  });
                                }}
                              />
                            </div>

                            <div className="col-span-2">
                              <EditableField
                                value={inf.pronunciation ?? ''}
                                placeholder="—"
                                onSave={async (val) => {
                                  const next = String(val).trim();
                                  await updateInflM.mutateAsync({
                                    inflectionId: inf.id,
                                    payload: { pronunciation: next },
                                  });
                                }}
                              />
                            </div>

                            <div className="col-span-1 flex justify-end">
                              <ConfirmDialog
                                title="Delete inflection?"
                                description="This cannot be undone."
                                confirmText="Delete"
                                trigger={
                                  <Button variant="destructive" size="sm">
                                    Del
                                  </Button>
                                }
                                onConfirm={async () => {
                                  await deleteInflM.mutateAsync(inf.id);
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoadingSpinner />
              <span>Syncing…</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Field(props: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground mb-1">{props.label}</div>
      {props.children}
    </div>
  );
}
