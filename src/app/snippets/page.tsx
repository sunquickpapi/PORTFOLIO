import { pageMetadata } from "@/lib/pageMetadata";
import SnippetsGalleryDetails from "./SnippetsGalleryDetails";

export const metadata = pageMetadata("Code Snippets", "A gallery of reusable code snippets by Naufal Nizam.", "/snippets");

export default function SnippetsPage() {
    return <SnippetsGalleryDetails />;
}
