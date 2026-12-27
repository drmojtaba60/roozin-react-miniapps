import { createRoot } from "react-dom/client";
import App from "../../libs/enterprise/features/operations";
import "../../libs/enterprise/shell/base.css";
import "./theme.css";
createRoot(document.getElementById("root")!).render(<App />);
