import { BrowserRouter } from "react-router-dom";
import AppRouter from "./routes/AppRouter";
import { LanguageProvider } from "./app/LanguageContext";
import "./App.css";

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </LanguageProvider>
  );
}
