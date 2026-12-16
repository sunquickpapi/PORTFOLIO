import { pageMetadata } from "@/lib/pageMetadata";

// page.tsx here is a client component, so its link-preview details live in this layout
export const metadata = pageMetadata("About", "Who Naufal Nizam is: studies, experience and what he builds.", "/about");

export default function Layout({ children }: { children: React.ReactNode }) {
    return children;
}
