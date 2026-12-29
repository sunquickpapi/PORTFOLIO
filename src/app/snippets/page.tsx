import { pageMetadata } from "@/lib/pageMetadata";
import DevNotebook from "@/components/DevLog/DevNotebook";
import ReadingNow from "@/components/ReadingNow";

export const metadata = pageMetadata("Dev Diary", "Today I Learned: short dated notes on code and tools by Naufal Nizam, plus his dev notes.", "/snippets");

export default function SnippetsPage() {
    return (
        <>
            <DevNotebook />
            <ReadingNow verb="reading the dev diary" />
        </>
    );
}
