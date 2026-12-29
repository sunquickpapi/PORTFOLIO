import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { cleanTil } from "@/lib/til";

/** "Today I Learned" lines for the Dev Log: newest first. */
export async function GET() {
    const { data, error } = await supabase.from("til").select("*").order("learned_on", { ascending: false }).order("created_at", { ascending: false });
    if (error) return NextResponse.json([]);
    return NextResponse.json(data || []);
}

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const row = cleanTil(await req.json().catch(() => null));
    if (!row.text) return NextResponse.json({ error: "Write what you learned first." }, { status: 400 });

    const { data, error } = await supabase.from("til").insert([row]).select();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data[0]);
}
