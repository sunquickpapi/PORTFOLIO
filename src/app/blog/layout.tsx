import { pageMetadata } from "@/lib/pageMetadata";

// page.tsx here is a client component, so its link-preview details live in this layout
export const metadata = pageMetadata("Journal", "Notes and stories from Naufal Nizam's journal.", "/blog");

export default function Layout({ children }: { children: React.ReactNode }) {
    return children;
}
