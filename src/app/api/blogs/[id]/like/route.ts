import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/** Like or unlike a post: body { liked: true | false }. The page remembers the choice per
 *  browser, so one visitor adds at most one like. The count never drops below zero. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    let liked: unknown;
    try {
        ({ liked } = await req.json());
    } catch {
        return NextResponse.json({ error: "Bad request" }, { status: 400 });
    }
    if (typeof liked !== "boolean") return NextResponse.json({ error: "Bad request" }, { status: 400 });

    const { data, error } = await supabase.rpc("blog_add_like", { p_id: id, p_delta: liked ? 1 : -1 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ like_count: data ?? 0 });
}
