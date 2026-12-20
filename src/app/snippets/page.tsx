import { pageMetadata } from "@/lib/pageMetadata";
import SnippetsGalleryDetails from "./SnippetsGalleryDetails";
import ReadingNow from "@/components/ReadingNow";

export const metadata = pageMetadata("Code Snippets", "A gallery of reusable code snippets by Naufal Nizam.", "/snippets");

export default function SnippetsPage() {
    return (
        <>
            <SnippetsGalleryDetails />
            <ReadingNow verb="browsing snippets" />
        </>
    );
}
