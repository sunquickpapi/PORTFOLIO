"use client";

import FileLink from "./FileLink";
import DevNotebook from "@/components/DevLog/DevNotebook";

/** Homepage: the dev diary notebook (latest Today I Learned lines + dev notes), with a link to the full diary. */
export default function Snippets() {
    return (
        <section id="snippets" style={{ scrollMarginTop: 0 }}>
            <div className="snippets-main-container">
                <DevNotebook home />
                <div className="file-link-row" style={{ marginTop: 36 }}>
                    <FileLink href="/snippets" no="04" title="Read the Dev Diary" />
                </div>
            </div>

            <style jsx>{`
                /* one full screen: the notebook sits in the middle (top padding clears the nav bar) */
                #snippets {
                    position: relative;
                    min-height: 100vh;
                    min-height: 100svh;
                    box-sizing: border-box;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    padding: 96px 0 40px;
                    overflow: hidden;
                }
                @media (min-width: 600px) {
                    #snippets {
                        padding-top: 124px;
                    }
                }
                .snippets-main-container {
                    width: 100%;
                    max-width: 1200px;
                    margin: 0 auto;
                    padding: 0 1.5rem;
                }
            `}</style>
        </section>
    );
}
