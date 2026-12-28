import { pageMetadata } from "@/lib/pageMetadata";
import DevNotebook from "@/components/DevLog/DevNotebook";
import ReadingNow from "@/components/ReadingNow";

export const metadata = pageMetadata("Dev Log", "Notes, code snippets and GitHub gists by Naufal Nizam, in one dated log.", "/snippets");

export default function SnippetsPage() {
    return (
        <>
            <DevNotebook />
            <ReadingNow verb="reading the dev log" />
        </>
    );
}
