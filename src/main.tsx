import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import rawStory from "../content/story.json";
import { parseStory, type Story } from "./content/schema.ts";
import { StoryPlayer } from "./engine/StoryPlayer.tsx";
import "./fonts.css";
import "./theme.css";

const root = createRoot(document.getElementById("root")!);

let story: Story | undefined;
try {
  story = parseStory(rawStory);
} catch (error) {
  root.render(<pre className="problem">{`story.json has problems:\n\n${(error as Error).message}`}</pre>);
}
if (story) {
  document.title = story.title;
  root.render(
    <StrictMode>
      <StoryPlayer story={story} />
    </StrictMode>,
  );
}
