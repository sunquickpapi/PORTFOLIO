import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
    const { data, error } = await supabase
        .from("notes")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.warn("Table 'notes' may not exist yet:", error.message);
        return NextResponse.json([]);
    }
    // private notes: visitors only get the title; the text stays here unless you're signed in to admin
    const session = await getServerSession(authOptions);
    const rows = (data || []).map((n) => (session || n.is_public !== false ? n : { ...n, content: "" }));
    return NextResponse.json(rows, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { data, error } = await supabase
        .from("notes")
        .insert([body])
        .select();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data[0]);
}
