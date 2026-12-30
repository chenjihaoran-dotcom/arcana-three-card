import { createRoot } from "react-dom/client";
import Home from "./app/page";
import Reading from "./app/reading/page";

const reading = new URLSearchParams(location.search).has("reading");
createRoot(document.getElementById("root")!).render(reading ? <Reading /> : <Home />);
