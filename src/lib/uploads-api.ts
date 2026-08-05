const BASE = "/api";

export interface UploadImageResponse {
  url: string;
}

export const uploadsApi = {
  uploadImage: async (file: File): Promise<UploadImageResponse> => {
    const body = new FormData();
    body.append("image", file);

    const res = await fetch(`${BASE}/admin/uploads/image`, {
      method: "POST",
      body,
    });

    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(
        (payload as { error?: string; message?: string })?.error
          ?? (payload as { message?: string })?.message
          ?? `HTTP ${res.status}`,
      );
    }

    return res.json() as Promise<UploadImageResponse>;
  },
};
