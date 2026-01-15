import { apiClient } from "./api_client";

export async function importMaknuuneTSV(projectId: string, file: File) {
  const form = new FormData();
  form.append("file", file);

  const res = await apiClient.post(
    `/api/v1/lexicon/projects/${projectId}/import/maknuune`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } }
  );

  return res.data as {
    roots_created: number;
    lexemes_created: number;
    inflections_created: number;
    rows_processed: number;
  };
}
