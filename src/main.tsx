import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import rawLooks from "../content/look.json";
import rawStory from "../content/story.json";
import { parseLooks, type Looks } from "./backdrop/look.ts";
import { parseStory, type Story } from "./content/schema.ts";
import { StoryPlayer } from "./engine/StoryPlayer.tsx";
import "./fonts.css";
import "./theme.css";

const root = createRoot(document.getElementById("root")!);

let story: Story | undefined;
let looks: Looks = {};
let file = "story.json";
try {
  story = parseStory(rawStory);
  file = "look.json";
  looks = parseLooks(rawLooks);
} catch (error) {
  story = undefined;
  root.render(<pre className="problem">{`${file} has problems:\n\n${(error as Error).message}`}</pre>);
}
if (story) {
  document.title = story.title;
  root.render(
    <StrictMode>
      <StoryPlayer story={story} looks={looks} />
    </StrictMode>,
  );
}
