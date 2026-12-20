import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|quora|whatsapp|telegram|discord|linkedin|headless/i;

/** Count one view of a post. The page calls this at most once a day per browser.
 *  Bots and link-preview fetchers are ignored, and so is the signed-in owner. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const ua = req.headers.get("user-agent") || "";
    const owner = await getServerSession(authOptions);

    if (BOT.test(ua) || owner) {
        const { data } = await supabase.from("blogs").select("view_count").eq("id", id).single();
        return NextResponse.json({ view_count: data?.view_count ?? 0, counted: false });
    }

    const { data, error } = await supabase.rpc("blog_add_view", { p_id: id });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ view_count: data ?? 0, counted: true });
}
