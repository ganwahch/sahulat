import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { store } from "./store";
import App from "./App";
import { initTheme } from "./lib/theme";
import "./index.css";

// Apply the saved/OS theme before the first paint (prevents a flash).
initTheme();

// App root: Redux store + Router + toast notifications wrap the whole app.
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <Toaster position="top-right" />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
