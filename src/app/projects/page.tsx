import { pageMetadata } from "@/lib/pageMetadata";
import ProjectsDetails from "./ProjectsDetails";

export const metadata = pageMetadata("Projects", "Every project Naufal Nizam has built, from AI tools to iOS apps and websites.", "/projects");

export default function AllProjectsPage() {
    return <ProjectsDetails />;
}
