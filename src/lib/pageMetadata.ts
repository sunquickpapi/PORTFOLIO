import type { Metadata } from "next";

// Link-preview details for a sub-page (title, description, address) that keep the site's
// preview image, name and card type, which Next would otherwise drop when a page sets its own openGraph.
export function pageMetadata(title: string, description: string, path: string): Metadata {
    const full = `${title} | Naufal Nizam`;
    return {
        title,
        description,
        alternates: { canonical: path },
        openGraph: {
            type: "website",
            siteName: "Naufal Nizam",
            locale: "en_MY",
            title: full,
            description,
            url: path,
            images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Naufal Nizam, Intelligent System Engineer. Portfolio and journal at fvlnzm.my" }],
        },
        twitter: {
            card: "summary_large_image",
            title: full,
            description,
            images: ["/opengraph-image.png"],
        },
    };
}
