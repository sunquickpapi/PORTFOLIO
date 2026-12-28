import { NextResponse } from "next/server";

// Public GitHub Gists for the Dev Log, with the first file's code. Cached for an hour.
// Uses GITHUB_TOKEN when it is set (higher rate limit); works without it too.
export const revalidate = 3600;

const USER = process.env.GITHUB_GIST_USER || "sunquickpapi";
const MAX_GISTS = 20;
const MAX_CODE = 20000; // characters; longer files are cut with a note

type GistFile = { filename: string; language: string | null; raw_url: string; size: number };
type Gist = {
    id: string;
    html_url: string;
    description: string | null;
    public: boolean;
    created_at: string;
    updated_at: string;
    files: Record<string, GistFile>;
};

export async function GET() {
    const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `bearer ${process.env.GITHUB_TOKEN}`;
    try {
        const res = await fetch(`https://api.github.com/users/${USER}/gists?per_page=${MAX_GISTS}`, {
            headers,
            next: { revalidate: 3600 },
        });
        if (!res.ok) return NextResponse.json([]);
        const list: Gist[] = await res.json();
        const gists = await Promise.all(
            list
                .filter((g) => g.public)
                .map(async (g) => {
                    const files = Object.values(g.files || {});
                    const first = files[0];
                    let code = "";
                    if (first?.raw_url) {
                        try {
                            const raw = await fetch(first.raw_url, { next: { revalidate: 3600 } });
                            if (raw.ok) code = await raw.text();
                        } catch {
                            code = "";
                        }
                    }
                    if (code.length > MAX_CODE) code = `${code.slice(0, MAX_CODE)}\n\n/* …cut short here, see the full file on GitHub */`;
                    return {
                        id: g.id,
                        title: (g.description || "").trim() || first?.filename || "Untitled gist",
                        filename: first?.filename || "",
                        language: first?.language || "",
                        files: files.length,
                        code,
                        url: g.html_url,
                        created_at: g.created_at,
                        updated_at: g.updated_at,
                    };
                }),
        );
        return NextResponse.json(gists);
    } catch {
        return NextResponse.json([]);
    }
}
