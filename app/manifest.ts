import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Syntinuum Podcast",
        short_name: "Syntinuum",
        description:
            "Conversations with the people building new technology, recorded while the work is still in progress.",
        start_url: "/",
        display: "standalone",
        background_color: "#030712",
        theme_color: "#030712",
        icons: [
            {
                src: "/icon.png",
                sizes: "500x500",
                type: "image/png",
            },
        ],
    };
}
