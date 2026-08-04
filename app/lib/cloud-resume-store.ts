"use client";

import type { ResumeDocument } from "./resume-model";

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const payload = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) {
    const error = new Error(payload.error ?? "云端请求失败") as Error & {
      status?: number;
      payload?: unknown;
    };
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

export const cloudResumeStore = {
  async list(): Promise<ResumeDocument[]> {
    const result = await requestJson<{ resumes: ResumeDocument[] }>("/api/resumes");
    return result.resumes;
  },

  async get(id: string): Promise<ResumeDocument | null> {
    try {
      const result = await requestJson<{ resume: ResumeDocument }>(
        `/api/resumes/${encodeURIComponent(id)}`,
      );
      return result.resume;
    } catch (error) {
      if ((error as { status?: number }).status === 404) return null;
      throw error;
    }
  },

  async create(document: ResumeDocument): Promise<ResumeDocument> {
    const result = await requestJson<{ resume: ResumeDocument }>("/api/resumes", {
      method: "POST",
      body: JSON.stringify({ document }),
    });
    return result.resume;
  },

  async save(
    document: ResumeDocument,
    expectedRevision = document.revision,
  ): Promise<ResumeDocument> {
    const result = await requestJson<{ resume: ResumeDocument }>(
      `/api/resumes/${encodeURIComponent(document.id)}`,
      {
        method: "PUT",
        body: JSON.stringify({ document, expectedRevision }),
      },
    );
    return result.resume;
  },

  async remove(id: string): Promise<void> {
    await requestJson<{ ok: true }>(`/api/resumes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
